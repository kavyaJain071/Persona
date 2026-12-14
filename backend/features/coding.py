from datetime import datetime

from flask import Blueprint, abort, current_app, jsonify

from .. import runner_client
from ..coding import LANGUAGES, MAX_CODE_LENGTH, MAX_CUSTOM_INPUT, STARTERS, judge
from ..database import (
    code_runs,
    coding_problems,
    coding_submissions,
    insert_document,
    preparation_tasks,
)
from ..prompts import build_code_review_prompt
from ..schemas import CodeReviewOutput
from .common import IST, json_body, record_activity, require_user

blueprint = Blueprint("coding", __name__)

VISIBLE = {"active": {"$ne": False}}
RUNS_PER_MINUTE = 10


def _error(message: str, status: int = 400):
    return jsonify({"success": False, "message": message}), status


def _problem(problem_id: str) -> dict:
    problem = coding_problems.find_one({"_id": problem_id, **VISIBLE})
    if problem is None:
        abort(404)
    return problem


def _submission_response(item: dict) -> dict:
    return {
        "id": item["_id"],
        "language": item["language"],
        "code": item["code"],
        "verdict": item["verdict"],
        "passed": item["passed"],
        "total": item["total"],
        "created_at": item["created_at"].astimezone(IST).isoformat(),
        "review": item.get("review"),
    }


@blueprint.route("/coding/problems")
def list_problems():
    user_id = require_user()
    attempted = set(coding_submissions.distinct("problem_id", {"user_id": user_id}))
    solved = set(coding_submissions.distinct("problem_id", {"user_id": user_id, "verdict": "accepted"}))
    return jsonify({"problems": [
        {
            "id": item["_id"],
            "title": item["title"],
            "difficulty": item["difficulty"],
            "topics": item["topics"],
            "solved": item["_id"] in solved,
            "attempted": item["_id"] in attempted,
        }
        for item in coding_problems.find(VISIBLE, {"tests": 0}).sort("position", 1)
    ]})


@blueprint.route("/coding/problems/<problem_id>")
def get_problem(problem_id: str):
    user_id = require_user()
    problem = _problem(problem_id)
    history = coding_submissions.find(
        {"user_id": user_id, "problem_id": problem_id}
    ).sort("_id", -1).limit(5)
    return jsonify({
        "id": problem["_id"],
        **{key: problem[key] for key in (
            "title", "difficulty", "topics", "statement", "input_format", "output_format", "samples",
        )},
        "languages": LANGUAGES,
        "starters": STARTERS,
        "runner_available": runner_client.available(),
        "submissions": [_submission_response(item) for item in history],
    })


def _read_code(data: dict) -> tuple[str, str, str | None]:
    language, code = data.get("language"), data.get("code")
    if language not in LANGUAGES:
        return "", "", "Choose a language"
    if not isinstance(code, str) or not code.strip():
        return "", "", "Write some code first"
    if len(code) > MAX_CODE_LENGTH:
        return "", "", f"Code must be {MAX_CODE_LENGTH} characters or fewer"
    return language, code, None


def _execute(user_id: int, language: str, code: str, inputs: list[str]):
    """Return (runner response, None) or (None, error response)."""
    since = datetime.now(IST).timestamp() - 60
    if code_runs.count_documents({"user_id": user_id, "seconds": {"$gt": since}}) >= RUNS_PER_MINUTE:
        return None, _error("Too many runs. Wait a minute and try again.", 429)
    now = datetime.now(IST)
    code_runs.insert_one({"user_id": user_id, "at": now, "seconds": now.timestamp()})
    try:
        return runner_client.run(language, code, inputs), None
    except runner_client.RunnerUnavailable:
        current_app.logger.exception("Code runner unavailable")
        return None, _error("Running code is unavailable. Start the app with Docker Compose.", 503)


@blueprint.route("/coding/problems/<problem_id>/run", methods=["POST"])
def run_code(problem_id: str):
    """Try code on the samples, or on the student's own input."""
    user_id = require_user()
    problem = _problem(problem_id)
    data = json_body()
    language, code, error = _read_code(data)
    custom = data.get("input")
    if not error and custom is not None and (not isinstance(custom, str) or len(custom) > MAX_CUSTOM_INPUT):
        error = "Input is too long"
    if error:
        return _error(error)

    cases = problem["samples"] if custom is None else [{"input": custom, "output": None}]
    response, failure = _execute(user_id, language, code, [case["input"] for case in cases])
    if failure:
        return failure
    if "compile_error" in response:
        return jsonify({"compile_error": response["compile_error"]})
    return jsonify({"results": [
        {
            "input": case["input"],
            "expected": case["output"],
            "output": result["stdout"],
            "error": result["stderr"],
            "seconds": result["seconds"],
            "verdict": result["status"] if case["output"] is None else judge(result, case["output"]),
        }
        for case, result in zip(cases, response["results"])
    ]})


@blueprint.route("/coding/problems/<problem_id>/submit", methods=["POST"])
def submit_code(problem_id: str):
    user_id = require_user()
    problem = _problem(problem_id)
    language, code, error = _read_code(json_body())
    if error:
        return _error(error)

    cases = [*problem["samples"], *problem["tests"]]
    response, failure = _execute(user_id, language, code, [case["input"] for case in cases])
    if failure:
        return failure

    detail = None
    if "compile_error" in response:
        verdict, passed, detail = "compile_error", 0, {"error": response["compile_error"]}
    else:
        verdicts = [judge(result, case["output"]) for case, result in zip(cases, response["results"])]
        verdicts += ["time_limit"] * (len(cases) - len(verdicts))
        passed = verdicts.count("accepted")
        verdict = next((item for item in verdicts if item != "accepted"), "accepted")
        if verdict != "accepted":
            index = verdicts.index(verdict)
            result = response["results"][index] if index < len(response["results"]) else {}
            detail = {"test": index + 1, "error": result.get("stderr", "")}
            # Only samples are shown; hidden tests stay hidden.
            if index < len(problem["samples"]):
                detail.update(
                    input=cases[index]["input"],
                    expected=cases[index]["output"],
                    output=result.get("stdout", ""),
                )

    submission = insert_document("coding_submissions", {
        "user_id": user_id,
        "problem_id": problem_id,
        "language": language,
        "code": code,
        "verdict": verdict,
        "passed": passed,
        "total": len(cases),
        "created_at": datetime.now(IST),
    })
    record_activity(user_id)
    if verdict == "accepted":
        # Tick off the matching task in any countdown plan.
        preparation_tasks.update_many(
            {"user_id": user_id, "problem_id": problem_id, "status": "pending"},
            {"$set": {"status": "completed", "completed_at": datetime.now(IST)}},
        )
    return jsonify({"submission": _submission_response(submission), "detail": detail})


@blueprint.route("/coding/submissions/<int:submission_id>/review", methods=["POST"])
def review_submission(submission_id: int):
    user_id = require_user()
    submission = coding_submissions.find_one({"_id": submission_id, "user_id": user_id})
    if submission is None:
        abort(404)
    if submission.get("review"):
        return jsonify({"review": submission["review"]})
    if not current_app.extensions["ai_available"]():
        return _error("AI review is unavailable. Configure FLASK_API_KEY and restart the API.", 503)
    try:
        review = current_app.extensions["generate_output"](
            build_code_review_prompt(
                _problem(submission["problem_id"]),
                LANGUAGES[submission["language"]],
                submission["code"],
                submission["verdict"],
            ),
            CodeReviewOutput,
        )
    except Exception:
        current_app.logger.exception("Code review failed")
        return _error("Could not review your code. Please try again.", 500)
    coding_submissions.update_one({"_id": submission_id}, {"$set": {"review": review}})
    return jsonify({"review": review})
