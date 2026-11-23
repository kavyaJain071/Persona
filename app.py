from flask import Flask, jsonify, request
from flask_cors import CORS
import os
import google.generativeai as genai
from dotenv import load_dotenv
from flask_sqlalchemy import SQLAlchemy
from flask import session
from werkzeug.security import generate_password_hash, check_password_hash

import json
from sqlalchemy import JSON

from datetime import datetime
from zoneinfo import ZoneInfo

import time
load_dotenv()
IST = ZoneInfo("Asia/Kolkata")

app = Flask(__name__)


app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///interview.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["SECRET_KEY"] = os.getenv("SECRET_KEY")
app.config['SESSION_COOKIE_DOMAIN'] = False

app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=False,

)

db = SQLAlchemy(app)

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)

    username = db.Column(
        db.String(50),
        unique=True,
        nullable=False
    )

    password_hash = db.Column(
        db.String(255),
        nullable=False
    )

    admin = db.Column(db.Boolean, default=False)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(
            self.password_hash,
            password
        )

class Role(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(50))
    icon = db.Column(db.String(20))
    description = db.Column(db.String(500))
    beginner_topics = db.Column(db.Text)
    individual_topics = db.Column(db.Text)

class Roadmap(db.Model):
    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("user.id"),
        nullable=False
    )

    role_id = db.Column(
        db.Integer,
        db.ForeignKey("role.id"),
        nullable=False
    )

    roadmap_json = db.Column(
        db.JSON,
        nullable=False
    )

    current_step = db.Column(
        db.Integer, default=1
    )

    created_at = db.Column(
        db.DateTime,
        default=lambda: datetime.now(IST)
    )

class RoadmapStepProgress(db.Model):

    id = db.Column(db.Integer, primary_key=True)

    roadmap_id = db.Column(
        db.Integer,
        db.ForeignKey("roadmap.id"),
        nullable=False
    )

    step_number = db.Column(
        db.Integer,
        nullable=False
    )

    progress_info = db.Column(
        db.String,
        default = "",
    )

    completed_at = db.Column(
        db.DateTime
    )
    
class InterviewSession(db.Model):

    id = db.Column(db.Integer, primary_key=True)

    roadmap_id = db.Column(
        db.Integer,
        db.ForeignKey("roadmap.id"),
        nullable=False
    )

    step_number = db.Column(
        db.Integer,
        nullable=False
    )

    current_question = db.Column(db.Integer, default=1)

    total_questions = db.Column(db.Integer, default=10)

    started_at = db.Column(
        db.DateTime,
        default=lambda: datetime.now(IST)
    )

    completed_at = db.Column(
        db.DateTime
    )

    technical_score = db.Column(db.Float)

    communication_score = db.Column(db.Float)

    speech_score = db.Column(db.Float)

    overall_score = db.Column(db.Float)

    feedback_generated = db.Column(
        db.Boolean,
        default=False
    )

    strengths = db.Column(db.JSON)

    weaknesses = db.Column(db.JSON)

    recommendations = db.Column(db.JSON)

    passed = db.Column(
        db.Boolean,
        default=False
    )

class InterviewQuestion(db.Model):

    id = db.Column(db.Integer, primary_key=True)

    session_id = db.Column(
        db.Integer,
        db.ForeignKey("interview_session.id"),
        nullable=False
    )

    evaluation_dimensions = db.Column(
        db.JSON
    )

    question_order = db.Column(
        db.Integer
    )

    question_type = db.Column(
        db.String(30)
    )

    difficulty_level = db.Column(
        db.String(20)
    )

    question = db.Column(
        db.Text
    )

    thinking_time = db.Column(db.Integer)

    time_limit = db.Column(db.Integer)

    reference_answer = db.Column(
        db.Text
    )

    expected_answer_points = db.Column(db.JSON)

    transcript = db.Column(
        db.Text
    )

    technical_score = db.Column(db.Float)

    communication_score = db.Column(db.Float)

    speech_score = db.Column(db.Float)

    feedback = db.Column(db.Text)

    answered = db.Column(
        db.Boolean,
        default=False
    )


API_KEY = os.getenv('FLASK_API_KEY')

if not API_KEY:
    raise ValueError("API_KEY is not set")


genai.configure(api_key=API_KEY)
model = genai.GenerativeModel("gemini-2.5-flash-lite")

@app.route('/register', methods=['POST'])
def register():

    data = request.get_json()

    username = data.get("username")
    password = data.get("password")

    if User.query.filter_by(username=username).first():
        return jsonify({
            "success": False,
            "message": "Username already exists"
        }), 400

    user = User(
        username=username
    )

    user.set_password(password)

    db.session.add(user)
    db.session.commit()

    return jsonify({
        "success": True
    }), 201

@app.route('/login', methods=['POST'])
def login():

    data = request.get_json()
    
    username = data.get("userNameTmp")
    password = data.get("password")

    user = User.query.filter_by(
        username=username
    ).first()

    if not user or not user.check_password(password):
        return jsonify({
            "success": False,
            "message": "Invalid credentials"
        }), 401

    if (user.id):
        session["user_id"] = user.id
        session["user_name"] = user.username

    return jsonify({
        "success": True,
        "username": user.username
    })

@app.route('/me')
def me():
    user_id = session.get("user_id")
    if not user_id:
        return jsonify({
            "authenticated": False
        }), 401

    user = User.query.get(user_id)

    return jsonify({
        "authenticated": True,
        "username": user.username,
    })

@app.route('/logout', methods=['POST'])
def logout():
    session.clear()
    time.sleep(0.5)
    return jsonify({
        "success": True
    })

@app.route("/roadmaps")
def dashboard():

    user = User.query.filter_by(
        id=session.get("user_id")
    ).first()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found/ Login to continue"
        }), 404

    roadmaps = Roadmap.query.filter_by(
        user_id=user.id
    ).all()

    result = []

    for roadmap in roadmaps:

        role = Role.query.get(
            roadmap.role_id
        )

        result.append({
            "roadmap_id": roadmap.id,
            "role_title": role.title,
            "role_icon": role.icon
        })

    return jsonify(result)

@app.route("/roles")
def get_roles():

    roles = Role.query.all()

    return jsonify([
        {
            "id": role.id,
            "title": role.title,
            "description": role.description,
        }
        for role in roles
    ])

@app.route("/role/<int:id>")
def get_role(id):

    role = Role.query.get_or_404(id)

    return jsonify({
        "id": role.id,
        "title": role.title,
        "description": role.description,
        "beginner_topics": role.beginner_topics,
        "individual_topics": role.individual_topics
    })

@app.route("/generate-roadmap", methods=["POST"])
def generate_roadmap():

    data = request.get_json()

    role_id = data["role_id"]
    user_id = session.get("user_id")
    if not user_id:
        return jsonify({
            "success": False
        }), 401

    mode = data["mode"]

    topics = data["topics"]

    role = Role.query.get(role_id)

    prompt = f"""
You are an expert technical interview coach, senior software engineer,
hiring manager, and curriculum designer.

Your task is to create a complete personalized interview preparation roadmap.

The roadmap will be used by an AI Interview Platform.

The purpose is NOT to teach everything about the role.

The purpose is to maximize the candidate's interview readiness.

--------------------------------------------------
ROLE
--------------------------------------------------

{role.title}

--------------------------------------------------
PREPARATION MODE
--------------------------------------------------

{mode}

--------------------------------------------------
SELECTED TOPICS
--------------------------------------------------

{json.dumps(topics, indent=2)}

--------------------------------------------------
ROADMAP REQUIREMENTS
--------------------------------------------------

Create a realistic roadmap.

The roadmap must:

1. Follow a logical learning order.
2. Focus on interview preparation.
3. Cover all selected topics.
4. Prioritize concepts frequently asked in interviews.
5. Include revision checkpoints.
6. Include interview checkpoints.
7. Include coding checkpoints whenever appropriate.

--------------------------------------------------
FOR EACH STEP
--------------------------------------------------

Generate:

- step_number
- title
- objective
- estimated_duration

For each topic generate:

- name
- language_used
- what_to_study
- key_concepts
- common_mistakes
- interview_focus

--------------------------------------------------
EVALUATION DESIGN
--------------------------------------------------

For each step generate:

- evaluation_dimensions

Examples:

DSA:
- Problem Solving
- Complexity Analysis
- Communication
- Code Quality

DBMS:
- SQL Knowledge
- Database Design
- Query Optimization

System Design:
- Scalability
- Tradeoffs
- Communication

--------------------------------------------------
CODING ROUND POLICY
--------------------------------------------------

For each step determine:

- applicable
- recommended_difficulty
- evaluation_criteria

DO NOT generate coding questions.

--------------------------------------------------
INTERVIEW GENERATION GUIDANCE
--------------------------------------------------

Provide guidance for future interview generation.

--------------------------------------------------
COMPLETION CRITERIA
--------------------------------------------------

Generate:

- passing_score
- completion_requirements

--------------------------------------------------
OUTPUT
--------------------------------------------------

Return ONLY valid JSON.

No markdown.
No explanations.
No code fences.

{{
    "role": "",
    "estimated_total_duration": "",
    "roadmap": [
        {{
            "step_number": 1,
            "title": "",
            "objective": "",
            "estimated_duration": "",

            "topics": [
                {{
                    "name": "",
                    "language_used": "",
                    "what_to_study": [],
                    "key_concepts": [],
                    "common_mistakes": [],
                    "interview_focus": []
                }}
            ],

            "evaluation_dimensions": [],

            "coding_round_policy": {{
                "applicable": true,
                "recommended_difficulty": "",
                "evaluation_criteria": []
            }},

            "interview_generation_guidance": [],

            "passing_score": 75,

            "completion_requirements": []
        }}
    ]
}}
"""

    try:
        res = model.generate_content(prompt)

        roadmap_text = (
            res.text
            .replace("```json", "")
            .replace("```", "")
            .strip()
        )

        roadmap_dict = json.loads(roadmap_text)

    except Exception as e:

        return jsonify({
            "success": False,
            "message": str(e)
        }), 500

    roadmap = Roadmap(
        user_id=user_id,
        role_id=role_id,
        roadmap_json=roadmap_dict
    )

    db.session.add(roadmap)
    db.session.flush()      # Gets roadmap.id without committing

    for step in roadmap_dict["roadmap"]:
        db.session.add(
            RoadmapStepProgress(
                roadmap_id=roadmap.id,
                step_number=step["step_number"]
            )
        )

    db.session.commit()

    return jsonify({
        "success": True,
        "roadmap_id": roadmap.id
    })

@app.route("/roadmap/<int:id>")
def get_roadmap(id):

    roadmap = Roadmap.query.get_or_404(id)

    if roadmap.user_id != session.get("user_id"):
        return jsonify({
            "success": False
        }), 401

    return jsonify({
        "id": roadmap.id,
        "roadmap": roadmap.roadmap_json,
        "current_step": roadmap.current_step,
    })

@app.route("/generate-interview", methods=["POST"])
def generate_interview():
    data = request.get_json()
    print(data)
    roadmap_id = data["roadmap_id"]
    step_number = data["step_number"]

    user_id = session.get("user_id")

    roadmap = Roadmap.query.get_or_404(roadmap_id)

    if roadmap.user_id != user_id:
        return jsonify({
            "success": False
        }), 401

    interviews = InterviewSession.query.filter_by(roadmap_id= roadmap_id).all()

    for interview in interviews:
        if (interview and interview.current_question <= interview.total_questions):
            return jsonify({

                "success": True,

                "session_id": interview.id

            })

    roadmap_json = roadmap.roadmap_json

    step = None

    for s in roadmap_json["roadmap"]:
        if s["step_number"] == step_number:
            step = s
            break

    if not step:
        return jsonify({
            "success": False,
            "message": "Step not found"
        }), 404

    progress = RoadmapStepProgress.query.filter_by(
        roadmap_id=roadmap.id,
        step_number=step_number
    ).first()

    past_feedback=""

    if progress is None or progress.progress_info == "":
        past_feedback = "Not given any interview yet"
    else:
        past_feedback = progress.progress_info
        
    prompt = f"""
    You are a Senior Software Engineering Interviewer.

    You are conducting an interview for ONE roadmap step.

    The roadmap step is:

    {json.dumps(step, indent=2)}

    --------------------------------------------

    The past interview feedback is:

    {past_feedback}

    Generate EXACTLY 10 interview questions.

    Question distribution:

    6 Technical

    2 Scenario Based

    1 Behavioural

    1 Rapid Fire

    Difficulty should gradually increase.

    Questions must evaluate the following dimensions:

    {json.dumps(step["evaluation_dimensions"], indent=2)}

    Coding Round Policy:

    {json.dumps(step["coding_round_policy"], indent=2)}

    Every question must contain:

    - order
    - question_type
        Possible values:
        - technical
        - coding
        - behavioral
        - scenario
        - rapid_fire
    - difficulty
    - question
    - thinking_time(in sec)
    - time_limit(in sec)
    - evaluation_dimensions
    - reference_answer
    - expected_answer_points

    reference_answer should be an ideal interview answer suitable for a senior interviewer.
    expected_answer_points should contain only concise bullet points representing the essential concepts expected from the candidate.

    if the question type is a mix of coading and other thing then prefer coading.

    For coding questions:

        reference_answer should contain ONLY the code.

        Do NOT wrap it in markdown.

        Do NOT use ```cpp.

        Return it as a JSON string with escaped newlines.

    Return ONLY valid JSON.
    Escape all backslashes according to the JSON specification.
    Do not include markdown fences.

    {{
        "questions":[
            {{
                "order":1,
                "question_type":"",
                "difficulty":"",
                "question":"",
                "thinking_time":0,
                "time_limit":0,
                "evaluation_dimensions":[],
                "reference_answer":"",
                "expected_answer_points":[]
            }}
        ]
    }}
    """
    res = model.generate_content(prompt)

    text = (
        res.text
        .replace("```json","")
        .replace("```","")
        .strip()
    )

    print(text)

    questions = json.loads(text)["questions"]

    session_obj = InterviewSession(

        roadmap_id=roadmap.id,

        step_number=step_number

    )

    db.session.add(session_obj)

    db.session.commit()

    for q in questions:

        question = InterviewQuestion(

            session_id=session_obj.id,

            question_order=q["order"],

            question_type=q["question_type"],

            difficulty_level=q["difficulty"],

            question=q["question"],

            thinking_time=q["thinking_time"],
            
            time_limit=q["time_limit"],

            reference_answer=q["reference_answer"],

            evaluation_dimensions=q["evaluation_dimensions"],

            expected_answer_points=q["expected_answer_points"]

        )

        db.session.add(question)

    db.session.commit()

    return jsonify({

        "success": True,

        "session_id": session_obj.id

    })

@app.route("/fetch_interview/<int:session_id>")
def get_interview(session_id):

    interview = InterviewSession.query.get(session_id)

    if not interview:
        return jsonify({
            "success": False,
            "message": "Interview not found"
        }), 404

    questions = (
        InterviewQuestion.query
        .filter_by(session_id=session_id)
        .order_by(InterviewQuestion.question_order)
        .all()
    )

    return jsonify({
        "success": True,
        "session_id": interview.id,
        "step_number": interview.step_number,
        "questions": [
            {
                "id": q.id,
                "order": q.question_order,
                "type": q.question_type,
                "difficulty": q.difficulty_level,
                "question": q.question
            }
            for q in questions
        ]
    })

@app.route("/fetch_interview/<int:session_id>/current")
def current_question(session_id):

    session = InterviewSession.query.get_or_404(session_id)

    question = InterviewQuestion.query.filter_by(
        session_id=session_id,
        question_order=session.current_question
    ).first_or_404()

    return jsonify({

        "question_number": session.current_question,

        "total_questions": session.total_questions,

        "question": {

            "id": question.id,

            "question": question.question,

            "question_type": question.question_type,

            "difficulty": question.difficulty_level,

            "thinking_time": question.thinking_time,

            "time_limit": question.time_limit

        }

    })

@app.route("/interview/<int:session_id>/answer", methods=["POST"])
def submit_answer(session_id):

    session = InterviewSession.query.get_or_404(session_id)

    data = request.get_json()

    question = InterviewQuestion.query.filter_by(
        id=data["question_id"],
        session_id=session_id
    ).first_or_404()

    speech = data.get("speech_metrics") or {}

    # -------------------------
    # Save Answer
    # -------------------------

    question.transcript = data.get("transcript")

    question.language = data.get("language")

    question.answered = True

    # -------------------------
    # Next Question
    # -------------------------

    session.current_question += 1

    db.session.commit()

    if session.current_question > session.total_questions:

        session.completed_at = datetime.now(IST)

        db.session.commit()

        return jsonify({

            "finished": True

        })

    next_question = InterviewQuestion.query.filter_by(

        session_id=session_id,

        question_order=session.current_question

    ).first()

    return jsonify({

        "finished": False,

        "question_number": session.current_question,

        "total_questions": session.total_questions,

        "next_question": {

            "id": next_question.id,

            "question": next_question.question,

            "question_type": next_question.question_type,

            "difficulty": next_question.difficulty_level

        }

    })

@app.route("/interview/<int:session_id>/feedback", methods=["GET"])
def interview_feedback(session_id):

    user_id = session.get("user_id")

    interview_session = InterviewSession.query.get_or_404(session_id)

    if (interview_session.current_question < interview_session.total_questions):
        return jsonify({
            "success": False,
            "message": "interviewIncomplete"
        })
    

    roadmap = Roadmap.query.get(interview_session.roadmap_id)

    roadmap_step = RoadmapStepProgress.query.filter_by(roadmap_id=roadmap.id, step_number=interview_session.step_number).first()

    if roadmap.user_id != user_id:
        return jsonify({
            "success": False,
            "message": "Unauthorized"
        }), 401

    # ---------------------------------------------------------
    # Already evaluated?
    # ---------------------------------------------------------

    if interview_session.feedback_generated:

        return jsonify({
            "success": True,
            "cached": True,
            "roadmap_id": interview_session.roadmap_id,
            "step_number": interview_session.step_number,
            "overall_score": interview_session.overall_score,
            "technical_score": interview_session.technical_score,
            "communication_score": interview_session.communication_score,
            "speech_score": interview_session.speech_score,
            "passed": interview_session.passed,
            "strengths": interview_session.strengths,
            "weaknesses": interview_session.weaknesses,
            "recommendations": interview_session.recommendations,
            "questions": [
                {
                    "order": q.question_order,
                    "question": q.question,
                    "reference_answer": q.reference_answer,
                    "expected_answer_points": q.expected_answer_points,
                    "user_answer": q.transcript,
                    "technical_score": q.technical_score,
                    "communication_score": q.communication_score,
                    "speech_score": q.speech_score,
                    "feedback": q.feedback,
                }
                for q in InterviewQuestion.query.filter_by(
                    session_id=session_id
                ).order_by(
                    InterviewQuestion.question_order
                )
            ]
        })

    # ---------------------------------------------------------
    # Fetch all questions
    # ---------------------------------------------------------

    questions = InterviewQuestion.query.filter_by(
        session_id=session_id
    ).order_by(
        InterviewQuestion.question_order
    ).all()

    # ---------------------------------------------------------
    # Build Prompt
    # ---------------------------------------------------------

    prompt = """
You are a Senior Software Engineering Interviewer at Google.

Evaluate the following interview.

The candidate answered 10 interview questions.

For EACH question evaluate:

1. Technical Accuracy (0-100)

2. Communication (0-100)

3. Speech Quality (0-100)

Speech quality should consider:

- filler words
- response length
- confidence
- clarity

Do NOT be overly generous.

A score above 90 should be rare.

---------------------------------------------------

For every question return:

technical_score

communication_score

speech_score

feedback

---------------------------------------------------

After all questions generate:

technical_score

communication_score

speech_score

overall_score

passed

strengths (5)

weaknesses (5)

recommendations (5)

An summary that will help you to design the next interview according to strengths and weakness.

---------------------------------------------------

Return ONLY JSON.

Format:

{
    "questions":[
        {
            "question_order":1,
            "technical_score":82,
            "communication_score":80,
            "speech_score":78,
            "feedback":"..."
        }
    ],

    "overall":{

        "technical_score":83,

        "communication_score":80,

        "speech_score":79,

        "overall_score":81,

        "passed":true,

        "strengths":[
            ""
        ],

        "weaknesses":[
            ""
        ],

        "recommendations":[
            ""
        ],

        "summary": ""
    }
}

"""

    # ---------------------------------------------------------
    # Append Questions
    # ---------------------------------------------------------

    for q in questions:

        prompt += f"""

========================================================

QUESTION {q.question_order}

Question:

{q.question}

Question Type:

{q.question_type}

Difficulty:

{q.difficulty_level}

Evaluation Dimensions:

{json.dumps(q.evaluation_dimensions, indent=2)}

Expected Answer Points:

{json.dumps(q.expected_answer_points, indent=2)}

--------------------------------------------------------

Candidate Answer

{q.transcript}

========================================================

"""

    # ---------------------------------------------------------
    # Gemini
    # ---------------------------------------------------------

    response = model.generate_content(prompt)

    text = (
        response.text
        .replace("```json", "")
        .replace("```", "")
        .strip()
    )

    feedback = json.loads(text)

    # ---------------------------------------------------------
    # Save Question Feedback
    # ---------------------------------------------------------

    for result in feedback["questions"]:

        question = InterviewQuestion.query.filter_by(

            session_id=session_id,

            question_order=result["question_order"]

        ).first()

        if question is None:
            continue

        question.technical_score = result["technical_score"]

        question.communication_score = result["communication_score"]

        question.speech_score = result["speech_score"]

        question.feedback = result["feedback"]

    # ---------------------------------------------------------
    # Save Overall Scores
    # ---------------------------------------------------------

    overall = feedback["overall"]

    if (overall["passed"]):
        roadmap.current+=1

    roadmap_step.progress_info = overall["summary"]

    interview_session.technical_score = overall["technical_score"]

    interview_session.communication_score = overall["communication_score"]

    interview_session.speech_score = overall["speech_score"]

    interview_session.overall_score = overall["overall_score"]

    interview_session.passed = overall["passed"]

    interview_session.strengths = overall["strengths"]

    interview_session.weaknesses = overall["weaknesses"]

    interview_session.recommendations = overall["recommendations"]

    interview_session.feedback_generated = True

    interview_session.completed_at = datetime.now(IST)

    db.session.commit()

    # ---------------------------------------------------------
    # Return Feedback
    # ---------------------------------------------------------

    return jsonify({

        "success": True,

        "cached": False,

        "roadmap_id": interview_session.roadmap_id,

        "step_number": interview_session.step_number,

        "overall_score": interview_session.overall_score,

        "technical_score": interview_session.technical_score,

        "communication_score": interview_session.communication_score,

        "speech_score": interview_session.speech_score,

        "passed": interview_session.passed,

        "strengths": interview_session.strengths,

        "weaknesses": interview_session.weaknesses,

        "recommendations": interview_session.recommendations,

        "questions": [

            {
                "order": q.question_order,
                "question": q.question,
                "reference_answer": q.reference_answer,
                "expected_answer_points": q.expected_answer_points,
                "user_answer": q.transcript,
                "technical_score": q.technical_score,
                "communication_score": q.communication_score,
                "speech_score": q.speech_score,
                "feedback": q.feedback,

            }

            for q in InterviewQuestion.query.filter_by(

                session_id=session_id

            ).order_by(

                InterviewQuestion.question_order

            )

        ]

    })

@app.route("/past-interviews", methods=["POST"])
def past_interviews():
    user_id = session.get("user_id")

    data = request.get_json()

    roadmap_id = data.get("roadmap_id")
    roadmap_step_id = data.get("roadmap_step_id")

    query = (
        db.session.query(
            InterviewSession,
            Role.title.label("roadmap_title")
        )
        .join(Roadmap, InterviewSession.roadmap_id == Roadmap.id)
        .join(Role, Roadmap.role_id == Role.id)
        .filter(Roadmap.user_id == user_id)
    )

    if roadmap_id != -1:
        query = query.filter(
            InterviewSession.roadmap_id == roadmap_id
        )

    if roadmap_step_id != -1:
        query = query.filter(
            InterviewSession.step_number == roadmap_step_id
        )

    past_interviews = query.order_by(
        InterviewSession.started_at.desc()
    ).all()


    return jsonify({
        "past_interviews": [
            {
                "id": interview.id,
                "roadmap_id": interview.roadmap_id,
                "roadmap_title": roadmap_title,
                "step_number": interview.step_number,
                "overall_score": interview.overall_score,
                "technical_score": interview.technical_score,
                "communication_score": interview.communication_score,
                "speech_score": interview.speech_score,
                "passed": interview.passed,
                "created_at": interview.started_at,
            }
            for interview, roadmap_title in past_interviews
        ]
    })

CORS(app, supports_credentials=True, origins=["http://localhost:5173"])

if __name__ == '__main__':
    with app.app_context():
        db.create_all()    
        
    app.run(debug=True)
