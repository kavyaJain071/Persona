from .aptitude_questions import APTITUDE_QUESTIONS
from .coding_problems import PROBLEMS, build_tests
from .company_types import COMPANY_TYPES
from .database import (
    aptitude_questions,
    bank_questions,
    coding_problems,
    companies,
    initialize_database,
    insert_document,
    roles,
)
from .question_bank import QUESTIONS


ROLE = {
    "title": "Software Developer",
    "description": (
        "Software development is the process of designing, building, testing, "
        "and maintaining software applications. Prepare for technical, "
        "behavioral, and system design interviews through personalized "
        "roadmaps, topic-wise practice, and mock interviews."
    ),
    "icon": "Code2",
    "beginner_topics": (
        "Programming Basics:C++,Java,Python|"
        "OOP:C++,Java,Python|"
        "DSA Fundamentals:C++,Java,Python|"
        "DBMS Basics:|"
        "Computer Networks Basics:|"
        "Operating Systems Basics:"
    ),
    "individual_topics": (
        "DSA:C++,Java,Python|"
        "Frontend:JavaScript,TypeScript|"
        "Backend:Node.js,Java,Python,C#|"
        "DBMS:|"
        "OOP:C++,Java,Python,C#|"
        "Operating Systems:|"
        "Computer Networks:|"
        "System Design:|"
        "Projects:|"
        "Behavioral/HR:"
    ),
}

ROLES = (
    ROLE,
    {
        "title": "Frontend Developer",
        "description": (
            "Prepare for frontend interviews with a focused curriculum in "
            "web fundamentals, JavaScript, UI architecture, accessibility, "
            "performance, testing, and project storytelling."
        ),
        "icon": "Monitor",
        "beginner_topics": (
            "HTML and CSS:|"
            "JavaScript Fundamentals:JavaScript,TypeScript|"
            "Responsive Design:|"
            "Web Accessibility:"
        ),
        "individual_topics": (
            "React:JavaScript,TypeScript|"
            "Frontend Architecture:|"
            "Web Performance:|"
            "Testing:JavaScript,TypeScript|"
            "Projects:|"
            "Behavioral/HR:"
        ),
    },
    {
        "title": "Backend Developer",
        "description": (
            "Build interview readiness in API design, databases, networking, "
            "security, reliability, system design, and backend project reviews."
        ),
        "icon": "Code2",
        "beginner_topics": (
            "Programming Basics:Python,Java,Node.js|"
            "HTTP and APIs:|"
            "SQL Basics:|"
            "Data Structures:Python,Java"
        ),
        "individual_topics": (
            "API Design:|"
            "Databases:SQL,PostgreSQL,MongoDB|"
            "Caching:|"
            "System Design:|"
            "Security:|"
            "Testing:|"
            "Projects:|"
            "Behavioral/HR:"
        ),
    },
    {
        "title": "Data Scientist",
        "description": (
            "Practice Python, statistics, SQL, machine learning, experiment "
            "design, model evaluation, and explaining project impact."
        ),
        "icon": "Brain",
        "beginner_topics": (
            "Python Basics:Python|"
            "Statistics:|"
            "SQL Basics:|"
            "Data Analysis:Python"
        ),
        "individual_topics": (
            "Machine Learning:Python|"
            "Experimentation:Python|"
            "Model Evaluation:|"
            "Feature Engineering:|"
            "Data Visualization:Python|"
            "Projects:|"
            "Behavioral/HR:"
        ),
    },
    {
        "title": "Machine Learning Engineer",
        "description": (
            "Prepare for ML engineering interviews across Python, model "
            "fundamentals, data pipelines, deployment, and ML system design."
        ),
        "icon": "Brain",
        "beginner_topics": (
            "Python Basics:Python|"
            "Data Structures:Python|"
            "Linear Algebra:|"
            "Statistics:"
        ),
        "individual_topics": (
            "Machine Learning Fundamentals:Python|"
            "Deep Learning:Python|"
            "Model Serving:Python|"
            "Data Pipelines:Python|"
            "ML System Design:|"
            "Projects:|"
            "Behavioral/HR:"
        ),
    },
    {
        "title": "Data Analyst",
        "description": (
            "Prepare for analyst interviews across SQL, spreadsheets, statistics, dashboards, and explaining findings to non-technical people."
        ),
        "icon": "Database",
        "beginner_topics": "SQL Basics:|Spreadsheets:|Statistics:|Python Basics:Python",
        "individual_topics": "Advanced SQL:|Data Cleaning:Python|Data Visualization:|Business Metrics:|Case Studies:|Projects:|Behavioral/HR:",
    },
    {
        "title": "QA / Test Engineer",
        "description": (
            "Practise test design, automation, API testing, bug reporting, and the basics of how software is built and released."
        ),
        "icon": "Bot",
        "beginner_topics": "Testing Basics:|Programming Basics:Java,Python,JavaScript|SQL Basics:|HTTP and APIs:",
        "individual_topics": "Test Design:|Automation:Java,Python,JavaScript|API Testing:|CI/CD:|Projects:|Behavioral/HR:",
    },
    {
        "title": "DevOps / Cloud Engineer",
        "description": (
            "Get ready for questions on Linux, networking, containers, cloud services, deployment pipelines, and incident handling."
        ),
        "icon": "Code2",
        "beginner_topics": "Linux Basics:|Computer Networks Basics:|Scripting:Bash,Python|Git:",
        "individual_topics": "Containers:|CI/CD:|Cloud Services:|Infrastructure as Code:|Monitoring:|Projects:|Behavioral/HR:",
    },
    {
        "title": "Mobile App Developer",
        "description": (
            "Prepare for Android, iOS, and cross-platform interviews: app lifecycle, UI, data storage, networking, and performance."
        ),
        "icon": "Monitor",
        "beginner_topics": "Programming Basics:Kotlin,Swift,Dart,JavaScript|OOP:Kotlin,Swift,Dart|Data Structures:Java,Kotlin|HTTP and APIs:",
        "individual_topics": "Android:Kotlin,Java|iOS:Swift|Cross-platform:Dart,JavaScript|App Architecture:|Performance:|Projects:|Behavioral/HR:",
    },
    {
        "title": "Cybersecurity Analyst",
        "description": (
            "Study networking, common web vulnerabilities, cryptography basics, access control, and how to respond to incidents defensively."
        ),
        "icon": "Bot",
        "beginner_topics": "Computer Networks Basics:|Operating Systems Basics:|Linux Basics:|Programming Basics:Python",
        "individual_topics": "Web Security:|Cryptography:|Identity and Access:|Incident Response:|Security Monitoring:|Projects:|Behavioral/HR:",
    },
)


def seed_content() -> None:
    """Add built-in content that is missing. Existing entries are never changed,
    so edits made in the admin panel survive a restart."""
    for role in ROLES:
        if roles.find_one({"title": role["title"]}) is None:
            insert_document("roles", role)
    for position, question in enumerate(QUESTIONS):
        document = {key: value for key, value in question.items() if key != "id"}
        bank_questions.update_one(
            {"_id": question["id"]},
            {"$setOnInsert": {**document, "position": position}},
            upsert=True,
        )
    for position, problem in enumerate(PROBLEMS):
        if coding_problems.find_one({"_id": problem["id"]}):
            continue
        document = {
            key: value for key, value in problem.items()
            if key not in ("id", "solve", "hidden_inputs")
        }
        coding_problems.insert_one({
            "_id": problem["id"],
            **document,
            "tests": build_tests(problem),
            "position": position,
        })
    for position, question in enumerate(APTITUDE_QUESTIONS):
        document = {key: value for key, value in question.items() if key != "id"}
        aptitude_questions.update_one(
            {"_id": question["id"]},
            {"$setOnInsert": {**document, "position": position}},
            upsert=True,
        )
    for position, company in enumerate(COMPANY_TYPES):
        document = {key: value for key, value in company.items() if key != "id"}
        companies.update_one(
            {"_id": company["id"]},
            {"$setOnInsert": {**document, "position": position}},
            upsert=True,
        )


if __name__ == "__main__":
    initialize_database()
    seed_content()
