from .database import initialize_database, insert_document, roles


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
)


if __name__ == "__main__":
    initialize_database()
    for role in ROLES:
        if roles.find_one({"title": role["title"]}) is None:
            insert_document("roles", role)
