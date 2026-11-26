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


if __name__ == "__main__":
    initialize_database()
    if roles.find_one({"title": ROLE["title"]}) is None:
        insert_document("roles", ROLE)
