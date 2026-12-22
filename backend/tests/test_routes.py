"""Route tests against a real MongoDB, in a database that is dropped afterwards.

Skipped when MongoDB is not reachable. Run them inside the Compose API container.
"""
import os
import unittest
from datetime import timedelta
from unittest import mock

TEST_DATABASE = "persona_route_tests"
os.environ["MONGODB_DATABASE"] = TEST_DATABASE
os.environ.setdefault("SECRET_KEY", "route-tests")

try:
    from backend import app as app_module
    from backend import database
    from backend.seed import seed_content
except Exception as error:  # no MongoDB, or dependencies missing
    app_module = None
    IMPORT_ERROR = str(error)


@unittest.skipIf(app_module is None, "MongoDB is not available")
class RouteTestCase(unittest.TestCase):
    def setUp(self):
        assert database.mongo_db.name == TEST_DATABASE
        database.mongo_client.drop_database(TEST_DATABASE)
        database.initialize_database()
        seed_content()
        self.client = self.sign_up("student")

    @classmethod
    def tearDownClass(cls):
        database.mongo_client.drop_database(TEST_DATABASE)

    def sign_up(self, name):
        client = app_module.app.test_client()
        credentials = {"username": name, "password": "test-password"}
        client.post("/register", json=credentials)
        client.post("/login", json={"userNameTmp": name, "password": credentials["password"]})
        return client


class ErrorResponseTests(RouteTestCase):
    def test_missing_records_answer_in_json(self):
        response = self.client.get("/roadmap/999")

        self.assertEqual(response.status_code, 404)
        self.assertFalse(response.get_json()["success"])


class InterviewAnswerTests(RouteTestCase):
    def test_a_half_saved_answer_can_be_submitted_again(self):
        user = database.users.find_one({"username": "student"})
        roadmap = database.insert_document("roadmaps", {"user_id": user["_id"], "role_id": 1})
        interview = database.insert_document("interview_sessions", {
            "roadmap_id": roadmap["_id"], "current_question": 1,
            "total_questions": 1, "completed_at": None,
        })
        question = database.insert_document("interview_questions", {
            "session_id": interview["_id"], "question_order": 1, "answered": True,
        })

        response = self.client.post(
            f"/interview/{interview['_id']}/answer",
            json={"question_id": question["_id"], "transcript": "again"},
        )

        self.assertEqual(response.get_json(), {"finished": True})


class ReplanTests(RouteTestCase):
    def test_overdue_tasks_move_to_today_or_later(self):
        user = database.users.find_one({"username": "student"})
        roadmap = database.insert_document("roadmaps", {
            "user_id": user["_id"], "role_id": 1, "weekly_hours": 5,
        })
        task = database.insert_document("preparation_tasks", {
            "user_id": user["_id"], "roadmap_id": roadmap["_id"], "task_key": "a",
            "step_number": 1, "status": "pending", "scheduled_date": "2000-01-01",
        })

        self.assertEqual(self.client.post("/preparation-tasks/replan").status_code, 200)

        moved = database.preparation_tasks.find_one({"_id": task["_id"]})
        self.assertGreater(moved["scheduled_date"], "2000-01-01")


class QuestionBankRouteTests(RouteTestCase):
    def test_progress_is_private_to_each_student(self):
        marked = self.client.put("/question-bank/hr-01", json={"status": "revisit"})
        other = self.sign_up("classmate")

        def status_of(client):
            questions = client.get("/question-bank").get_json()["questions"]
            return next(item["status"] for item in questions if item["id"] == "hr-01")

        self.assertEqual(marked.status_code, 200)
        self.assertEqual(status_of(self.client), "revisit")
        self.assertIsNone(status_of(other))


class ApplicationRouteTests(RouteTestCase):
    def test_other_students_cannot_see_or_change_an_application(self):
        created = self.client.post("/applications", json={"company": "Acme", "role": "Intern"})
        application_id = created.get_json()["application"]["id"]
        other = self.sign_up("classmate")
        url = f"/applications/{application_id}"

        self.assertEqual(other.get("/applications").get_json()["applications"], [])
        self.assertEqual(other.put(url, json={"company": "x", "role": "y"}).status_code, 404)
        self.assertEqual(other.delete(url).status_code, 404)
        self.assertEqual(self.client.delete(url).status_code, 200)


class ProgressRouteTests(RouteTestCase):
    def test_practice_starts_a_streak_for_that_student_only(self):
        self.client.put("/question-bank/hr-01", json={"status": "confident"})
        other = self.sign_up("classmate")

        self.assertEqual(self.client.get("/progress").get_json()["streak"]["current"], 1)
        self.assertEqual(other.get("/progress").get_json()["streak"]["current"], 0)


def fake_model(prompt, output_schema):
    if output_schema.__name__ == "InterviewQuestionsOutput":
        return {"questions": [
            {
                "order": order, "question_type": "technical", "difficulty": "easy",
                "question": f"Question {order}", "thinking_time": 10, "time_limit": 60,
                "reference_answer": "Answer", "evaluation_dimensions": [],
                "expected_answer_points": ["Point"],
            }
            for order in range(1, 11)
        ]}
    score = {"technical_score": 40, "communication_score": 70, "speech_score": 70}
    return {
        "questions": [{"question_order": order, "feedback": "ok", **score} for order in range(1, 11)],
        "overall": {
            **score, "overall_score": 65, "passed": False, "summary": "s",
            "strengths": ["a"], "weaknesses": ["b"], "recommendations": ["c"],
        },
    }


class MockInterviewRouteTests(RouteTestCase):
    def setUp(self):
        super().setUp()
        for name, value in (("generation_graph", object()), ("_generate_output", fake_model)):
            patcher = mock.patch.object(app_module, name, value)
            patcher.start()
            self.addCleanup(patcher.stop)

    def test_mock_interview_from_start_to_report(self):
        resume = "Built a chat application with React and Flask during my course."
        created = self.client.post("/mock-interview", json={"resume": resume})
        self.assertEqual(created.status_code, 201)
        url = f"/interview/{created.get_json()['session_id']}"
        other = self.sign_up("classmate")
        self.assertEqual(other.get(f"{url}/feedback").status_code, 404)

        for question in self.client.get(f"/fetch_interview/{url.split('/')[-1]}").get_json()["questions"]:
            self.client.post(f"{url}/answer", json={"question_id": question["id"], "transcript": "a"})
        report = self.client.get(f"{url}/feedback").get_json()

        self.assertTrue(report["passed"])
        self.assertIsNone(report["roadmap_id"])
        history = self.client.post("/past-interviews", json={}).get_json()["past_interviews"]
        self.assertEqual(history[0]["roadmap_title"], "Resume mock")
        self.assertEqual(other.post("/past-interviews", json={}).get_json()["past_interviews"], [])
        weak = self.client.get("/review-questions").get_json()["questions"]
        self.assertEqual(len(weak), 10)
        self.assertEqual(self.client.get("/progress").get_json()["interview_count"], 1)
        stored = database.interview_sessions.find_one()
        self.assertNotIn(resume, str(stored))

    def test_rejects_empty_and_oversized_input(self):
        self.assertEqual(self.client.post("/mock-interview", json={}).status_code, 400)
        response = self.client.post("/mock-interview", json={"resume": "x" * 8001})
        self.assertEqual(response.status_code, 400)


class AdminRouteTests(RouteTestCase):
    def make_admin(self):
        database.users.update_one({"username": "student"}, {"$set": {"admin": True}})

    def test_students_cannot_use_admin_routes(self):
        for response in (
            self.client.get("/admin/roles"),
            self.client.post("/admin/questions", json={}),
            self.client.put("/admin/questions/hr-01", json={}),
        ):
            self.assertEqual(response.status_code, 403)

    def test_an_admin_can_add_and_hide_a_role(self):
        self.make_admin()
        form = {
            "title": "QA Intern", "description": "Testing.", "icon": "Bot",
            "beginner_topics": [],
            "individual_topics": [{"name": "Testing", "languages": ["Java"]}],
        }
        created = self.client.post("/admin/roles", json=form)
        self.assertEqual(created.status_code, 201)
        role_id = created.get_json()["item"]["id"]
        self.assertEqual(
            self.client.get(f"/role/{role_id}").get_json()["individual_topics"], "Testing:Java"
        )
        self.assertEqual(self.client.post("/admin/roles", json=form).status_code, 400)

        self.client.put(f"/admin/roles/{role_id}", json={**form, "active": False})
        titles = [role["title"] for role in self.client.get("/roles").get_json()]
        self.assertNotIn("QA Intern", titles)

    def test_admin_edits_survive_seeding_again(self):
        self.make_admin()
        item = self.client.get("/admin/questions").get_json()["items"][0]
        self.client.put(f"/admin/questions/{item['id']}", json={**item, "question": "Changed?"})
        seed_content()

        questions = self.client.get("/question-bank").get_json()["questions"]
        self.assertEqual(questions[0]["question"], "Changed?")


class LoginLockoutTests(RouteTestCase):
    def test_repeated_wrong_passwords_are_refused(self):
        client = app_module.app.test_client()
        wrong = {"userNameTmp": "student", "password": "wrong-password"}
        codes = [client.post("/login", json=wrong).status_code for _ in range(6)]

        self.assertEqual(codes, [401] * 5 + [429])


class LoginTokenTests(RouteTestCase):
    def test_login_sets_an_http_only_cookie_and_logout_removes_it(self):
        client = app_module.app.test_client()
        self.assertEqual(client.get("/roadmaps").status_code, 401)

        login = client.post("/login", json={"userNameTmp": "student", "password": "test-password"})
        cookie = login.headers["Set-Cookie"]
        self.assertIn("persona_token=", cookie)
        self.assertIn("HttpOnly", cookie)
        self.assertIn("SameSite=Lax", cookie)
        self.assertEqual(client.get("/me").get_json()["username"], "student")

        client.post("/logout")
        self.assertEqual(client.get("/me").status_code, 401)
        self.assertEqual(client.get("/roadmaps").status_code, 401)


def fake_runner(language, code, inputs, **options):
    """"Code" here is just the text every run prints."""
    return {"results": [
        {"status": "ok", "stdout": code, "stderr": "", "seconds": 0.01} for _ in inputs
    ]}


class CodingRouteTests(RouteTestCase):
    def setUp(self):
        super().setUp()
        patcher = mock.patch("backend.runner_client.run", fake_runner)
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_verdicts_solved_marks_and_privacy(self):
        url = "/coding/problems/array-sum"
        self.assertNotIn("tests", self.client.get(url).get_json())
        wrong = self.client.post(f"{url}/submit", json={"language": "python", "code": "15"}).get_json()

        self.assertEqual(wrong["submission"]["verdict"], "wrong_answer")
        self.assertEqual(wrong["submission"]["passed"], 1)

        database.coding_problems.update_one({"_id": "array-sum"}, {"$set": {
            "samples": [{"input": "1", "output": "ok"}], "tests": [{"input": "2", "output": "ok"}],
        }})
        right = self.client.post(f"{url}/submit", json={"language": "cpp", "code": "ok"}).get_json()
        self.assertEqual(right["submission"]["verdict"], "accepted")

        other = self.sign_up("classmate")
        self.assertEqual(other.get(url).get_json()["submissions"], [])
        review = f"/coding/submissions/{right['submission']['id']}/review"
        self.assertEqual(other.post(review).status_code, 404)
        self.assertEqual(self.client.get("/progress").get_json()["problems_solved"], 1)

    def test_runs_are_limited(self):
        body = {"language": "python", "code": "1"}
        codes = [self.client.post("/coding/problems/array-sum/run", json=body).status_code for _ in range(11)]

        self.assertEqual(codes, [200] * 10 + [429])


class AptitudeRouteTests(RouteTestCase):
    def test_answers_stay_hidden_until_submitted(self):
        attempt_id = self.client.post("/aptitude", json={"category": "logical"}).get_json()["id"]
        url = f"/aptitude/{attempt_id}"
        open_test = self.client.get(url).get_json()
        self.assertEqual(open_test["total"], 20)
        self.assertNotIn("answer", open_test["questions"][0])

        stored = database.aptitude_attempts.find_one()["questions"]
        answers = {item["_id"]: item["answer"] for item in stored[:5]}
        other = self.sign_up("classmate")
        self.assertEqual(other.get(url).status_code, 404)
        self.assertEqual(other.post(f"{url}/submit", json={"answers": answers}).status_code, 404)

        result = self.client.post(f"{url}/submit", json={"answers": answers}).get_json()
        self.assertEqual(result["correct"], 5)
        again = self.client.post(f"{url}/submit", json={"answers": {}}).get_json()
        self.assertEqual(again["correct"], 5)
        self.assertEqual(self.client.get("/progress").get_json()["aptitude"], {"tests": 1, "average": 25})

    def test_late_answers_do_not_count(self):
        attempt_id = self.client.post("/aptitude", json={"category": "verbal"}).get_json()["id"]
        attempt = database.aptitude_attempts.find_one()
        database.aptitude_attempts.update_one(
            {"_id": attempt_id}, {"$set": {"started_at": attempt["started_at"] - timedelta(hours=1)}}
        )
        answers = {item["_id"]: item["answer"] for item in attempt["questions"]}
        result = self.client.post(f"/aptitude/{attempt_id}/submit", json={"answers": answers}).get_json()

        self.assertEqual((result["correct"], result["timed_out"]), (0, True))


class PrepPlanRouteTests(RouteTestCase):
    def test_a_countdown_plan_is_private_and_ticks_off_solved_problems(self):
        target = (app_module.datetime.now(app_module.IST).date() + timedelta(days=10)).isoformat()
        created = self.client.post("/prep-plans", json={"company_id": "type-product", "target_date": target})
        self.assertEqual(created.status_code, 201)
        plan_id = created.get_json()["id"]
        tasks = self.client.get("/preparation-tasks").get_json()
        self.assertTrue(tasks["has_roadmaps"])
        self.assertEqual(tasks["tasks"][0]["task_type"], "prep")
        self.assertEqual(self.client.post("/preparation-tasks/replan").status_code, 200)

        coding_task = database.preparation_tasks.find_one({"problem_id": {"$exists": True}})
        database.coding_problems.update_one({"_id": coding_task["problem_id"]}, {"$set": {
            "samples": [{"input": "1", "output": "ok"}], "tests": [],
        }})
        with mock.patch("backend.runner_client.run", fake_runner):
            self.client.post(
                f"/coding/problems/{coding_task['problem_id']}/submit",
                json={"language": "python", "code": "ok"},
            )
        plan = self.client.get("/prep-plans").get_json()["plans"][0]
        self.assertEqual(plan["done"], 1)

        other = self.sign_up("classmate")
        self.assertEqual(other.get("/prep-plans").get_json()["plans"], [])
        self.assertEqual(other.delete(f"/prep-plans/{plan_id}").status_code, 404)
        self.assertEqual(self.client.delete(f"/prep-plans/{plan_id}").status_code, 200)
        self.assertEqual(database.preparation_tasks.count_documents({}), 0)

    def test_plans_need_a_future_date(self):
        for target in ("", "2000-01-01"):
            response = self.client.post("/prep-plans", json={"company_id": "type-startup", "target_date": target})
            self.assertEqual(response.status_code, 400)


if __name__ == "__main__":
    unittest.main()
