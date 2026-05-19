from flask import Flask, jsonify
from flask_cors import CORS
import os
import google.generativeai as genai
from dotenv import load_dotenv

app = Flask(__name__)
CORS(app)

load_dotenv()

API_KEY = os.getenv('FLASK_API_KEY')

if not API_KEY:
    raise ValueError("API_KEY is not set")


genai.configure(api_key=API_KEY)
model = genai.GenerativeModel("gemini-2.5-flash-lite")

@app.route('/getquestion')
def get_question():
    prompt = (
        f"Ask exactly 3 interview questions about Pyton. Difficulty: Medium"
        "Separate with <QSEP>. No numbering."
    )
    try:
        res = model.generate_content(prompt)
        questions = res.text
    except Exception:
        questions = "Tell me about Python<QSEP>Explain OOP<QSEP>What is a list?"
    return jsonify({"questions": questions})

if __name__ == '__main__':
    app.run(debug=True)
