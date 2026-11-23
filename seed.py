# seed.py

from app import app, db
from app import Role





with app.app_context():
    #InterviewSession.__table__.drop(db.engine)
    #InterviewSession.__table__.create(db.engine)
    

    role1 = Role(
        title="Software Developer",

        description=(
            "Software development is the process of designing, building, "
            "testing, and maintaining software applications. Prepare for "
            "technical, behavioral, and system design interviews through "
            "personalized roadmaps, topic-wise practice, and mock interviews."
        ),

        icon="Code2",

        beginner_topics=(
            "Programming Basics:C++,Java,Python|"
            "OOP:C++,Java,Python|"
            "DSA Fundamentals:C++,Java,Python|"
            "DBMS Basics:|"
            "Computer Networks Basics:|"
            "Operating Systems Basics:"
        ),

        individual_topics=(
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
        )
    )

    # session1 = InterviewTemplate(
    #     title="Python Fundamentals",
    #     rating=4.8,
    #     description="Core Python concepts including OOP and decorators",
    #     level="Intermediate",
    #     category="Programming",
    #     question_count=10,
    #     tags="python,oop,gil,decorators",
    #     topic_param="python"
    # )

    # session2 = InterviewTemplate(
    #     title = "Machine Learning",
    #     description = "Supervised learning, feature engineering and model evaluation.",
    #     level =  "Advanced",
    #     category = "AI",
    #     rating = 4.9,
    #     question_count = 15,
    #     tags = "ml,sklearn,pandas,statistics",
    #     topic_param = "ml"
    # )

    # #db.session.add(session1)
    # #db.session.add(session2)
    # #db.session.commit()
    # sessions = InterviewTemplate.query.all()
    db.session.add(role1)
    db.session.commit()

    # data = [
    #     {
    #         "title": s.title,
    #         "rating": s.rating,
    #         "description": s.description,
    #         "level": s.level,
    #         "category": s.category,
    #         "question_count": s.question_count,
    #         "tags": s.tags,
    #         "topic_param": s.topic_param,
    #     }
    #     for s in sessions
    # ]

    # print(data)