"""Content management for admins. Nothing here reads students' private data."""
from flask import Blueprint, abort, jsonify

from ..content import (
    HR_ROLE,
    decode_topics,
    validate_aptitude,
    validate_bank_question,
    validate_company,
    validate_event,
    validate_problem,
    validate_role,
)
from ..database import (
    aptitude_questions,
    bank_questions,
    coding_problems,
    companies,
    events,
    insert_document,
    next_id,
    roles,
)
from .common import json_body, require_admin

blueprint = Blueprint("admin", __name__)


def _role_titles() -> list[str]:
    return [role["title"] for role in roles.find().sort("_id", 1)]


def _role_to_form(role: dict) -> dict:
    return {
        **role,
        "beginner_topics": decode_topics(role.get("beginner_topics")),
        "individual_topics": decode_topics(role.get("individual_topics")),
    }


def _check_role(values: dict, current: dict | None) -> str | None:
    other = roles.find_one({"title": values["title"]})
    if other and (current is None or other["_id"] != current["_id"]):
        return "A role with this title already exists"
    return None


def _role_saved(values: dict, current: dict | None) -> None:
    # Bank questions refer to their role by title.
    if current and current["title"] != values["title"]:
        bank_questions.update_many({"role": current["title"]}, {"$set": {"role": values["title"]}})


def _check_bank_question(values: dict, current: dict | None) -> str | None:
    if values["role"] != HR_ROLE and values["role"] not in _role_titles():
        return "Choose an existing role"
    return None


def _aptitude_to_form(question: dict) -> dict:
    options = question["options"]
    return {
        **question,
        "correct_option": options[question["answer"]],
        "wrong_options": [item for index, item in enumerate(options) if index != question["answer"]],
    }


class Resource:
    def __init__(self, collection, validate, *, integer_ids=False, check=None,
                 saved=None, to_form=None, options=None, sort="position"):
        self.collection = collection
        self.validate = validate
        self.integer_ids = integer_ids
        self.check = check
        self.saved = saved
        self.to_form = to_form or (lambda document: document)
        self.options = options or (lambda: {})
        self.sort = sort

    def response(self, document: dict) -> dict:
        form = self.to_form(document)
        return {
            **{key: value for key, value in form.items() if key != "_id"},
            "id": document["_id"],
            "active": document.get("active", True),
        }


RESOURCES = {
    "roles": Resource(
        roles, validate_role, integer_ids=True, check=_check_role,
        saved=_role_saved, to_form=_role_to_form, sort="_id",
    ),
    "questions": Resource(
        bank_questions, validate_bank_question, check=_check_bank_question,
        options=lambda: {"role": [HR_ROLE, *_role_titles()]},
    ),
    "problems": Resource(coding_problems, validate_problem),
    "aptitude": Resource(aptitude_questions, validate_aptitude, to_form=_aptitude_to_form),
    "companies": Resource(companies, validate_company),
    "events": Resource(events, validate_event, sort="date"),
}


def _resource(name: str) -> Resource:
    require_admin()
    if name not in RESOURCES:
        abort(404)
    return RESOURCES[name]


def _error(message: str, status: int = 400):
    return jsonify({"success": False, "message": message}), status


@blueprint.route("/admin/<name>")
def list_items(name: str):
    resource = _resource(name)
    return jsonify({
        "items": [resource.response(item) for item in resource.collection.find().sort(resource.sort, 1)],
        "options": resource.options(),
    })


@blueprint.route("/admin/<name>", methods=["POST"])
def create_item(name: str):
    resource = _resource(name)
    values, error = resource.validate(json_body())
    if not error and resource.check:
        error = resource.check(values, None)
    if error:
        return _error(error)
    if resource.integer_ids:
        document = insert_document(resource.collection.name, values)
    else:
        number = next_id(resource.collection.name)
        document = {"_id": f"{name}-a{number}", "position": 100000 + number, **values}
        resource.collection.insert_one(document)
    return jsonify({"success": True, "item": resource.response(document)}), 201


@blueprint.route("/admin/<name>/<item_id>", methods=["PUT"])
def update_item(name: str, item_id: str):
    resource = _resource(name)
    if resource.integer_ids:
        if not item_id.isdecimal():
            abort(404)
        item_id = int(item_id)
    current = resource.collection.find_one({"_id": item_id})
    if current is None:
        abort(404)
    values, error = resource.validate(json_body())
    if not error and resource.check:
        error = resource.check(values, current)
    if error:
        return _error(error)
    resource.collection.update_one({"_id": item_id}, {"$set": values})
    if resource.saved:
        resource.saved(values, current)
    return jsonify({"success": True, "item": resource.response({**current, **values})})
