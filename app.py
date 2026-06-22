from flask import Flask, jsonify, request
from flask_cors import CORS
import os
import google.generativeai as genai
from dotenv import load_dotenv
from flask_sqlalchemy import SQLAlchemy

from werkzeug.security import generate_password_hash, check_password_hash

import json 

from datetime import datetime
from zoneinfo import ZoneInfo

IST = ZoneInfo("Asia/Kolkata")

app = Flask(__name__)
CORS(app)

app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///interview.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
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
    
class InterviewTemplate(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(50), nullable=False)
    rating = db.Column(db.Float, nullable=False)
    description = db.Column(db.String(200), nullable=False)
    level = db.Column(db.String(20), nullable=False)
    category = db.Column(db.String(20), nullable=False)
    question_count = db.Column(db.Integer, default=3)
    tags = db.Column(db.String(200), nullable=False)
    topic_param = db.Column(db.String(100), nullable=False)


class InterviewSession(db.Model):
    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey('user.id'),
        nullable = False,
    )

    template_id = db.Column(
        db.Integer,
        db.ForeignKey('interview_template.id'),
        nullable=False
    )

    dateTime = db.Column(db.DateTime, default=lambda: datetime.now(IST))

    total_score = db.Column(db.Float)
    max_score = db.Column(db.Float)

class InterviewQuestionResult(db.Model):
    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey('user.id'),
        nullable = False,
    )

    session_id = db.Column(
        db.Integer,
        db.ForeignKey('interview_session.id'),
        nullable=False
    )

    question = db.Column(db.Text, nullable=False)

    answer = db.Column(db.Text)

    score = db.Column(db.Integer)

    feedback = db.Column(db.Text)

load_dotenv()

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

    return jsonify({
        "success": True,
        "user_id": user.id,
        "username": user.username,
        "admin": user.admin,
    })

@app.route("/api/sessions")
def get_sessions():
    sessions = InterviewTemplate.query.all()

    return jsonify([
        {
            "id": s.id,
            "title": s.title,
            "rating": s.rating,
            "description": s.description,
            "level": s.level,
            "category": s.category,
            "question_count": s.question_count,
            "tags": s.tags,
            "topic_param": s.topic_param
        }
        for s in sessions
    ])

@app.route('/getquestion/<id>')
def get_question(id):
    print(id)
    session = InterviewTemplate.query.get(id)
    prompt = (
        f"Ask exactly {session.question_count} interview questions about {session.title}. Difficulty: {session.level}"
        "Separate with <QSEP>. No numbering."
    )
    try:
        res = model.generate_content(prompt)
        questions = res.text
    except Exception:
        questions = "Tell me about Python<QSEP>Explain OOP<QSEP>What is a list?"
    return jsonify({"questions": questions})

@app.route('/review', methods=['POST'])
def review():
    data = request.get_json()

    question_list = data.get("questionList")
    answer_list = data.get("updatedAnswersList")
    template_id = data.get("id")
    user_id = data.get("user_id")
    print("user_id:", user_id, type(user_id))
    print("template_id:", template_id, type(template_id))

    print(question_list)
    print(answer_list)

    qa_block = ""

    for i, (q, a) in enumerate(zip(question_list, answer_list), 1):
        qa_block += f"""
    QUESTION {i}:
    {q}

    USER_ANSWER:
    {a or '[NO ANSWER]'}

    """

    prompt = f"""
    You are an interview evaluator.

    Return ONLY valid JSON.

    Each question must contain:
    - question
    - score
    - markdown_feedback

    markdown_feedback must use markdown formatting:
    - headings
    - bullet points
    - tables if useful
    - bold text

    markdown_feedback must:
    - use blank lines between sections
    - use proper markdown paragraphs
    - avoid dense text blocks
    - add spacing between headings and listsmarkdown_feedback must:
    - use blank lines between sections
    - use proper markdown paragraphs
    - avoid dense text blocks
    - add spacing between headings and lists
    
    Do NOT use code fences.
    Return a JSON array.

    Questions:
    {qa_block}
    """

    try:
        res = model.generate_content(prompt)
        feedback_text = res.text
    except Exception:
        feedback_text = qa_block

    feedback_text = feedback_text.replace("```json", "").replace("```", "").strip()
    try:
        feedback_list = json.loads(feedback_text)
        print(feedback_text)
    except json.JSONDecodeError:
        return jsonify({
            "success": False,
            "message": "Invalid AI response"
        }), 500
    print(feedback_list)

    session = InterviewSession(
        user_id=user_id,
        template_id=template_id,
        total_score=sum(item["score"] for item in feedback_list),
        max_score=len(feedback_list) * 5
    )
    db.session.add(session)
    db.session.commit()

    for idx, item in enumerate(feedback_list):
        result = InterviewQuestionResult(
            user_id=user_id,
            session_id=session.id,
            question=item["question"],
            score=item["score"],
            feedback=item["markdown_feedback"],
            answer=answer_list[idx] if idx < len(answer_list) else ""
        )

        db.session.add(result)

    db.session.commit()

    return jsonify({
        "success": True,
        "session_id": session.id,
    }), 201


@app.route('/feedback/<int:session_id>')
def get_feedback(session_id):
    results = InterviewQuestionResult.query.filter_by(
        session_id=session_id
    ).all()

    return jsonify([
        {
            "question": r.question,
            "answer": r.answer,
            "score": r.score,
            "markdown_feedback": r.feedback
        }
        for r in results
    ])

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True)
