"""General company types to start from. Admins add real companies themselves."""

COMPANY_TYPES = (
    {
        "id": "type-service",
        "name": "Service-based company",
        "description": "A general preparation track for IT services and consulting style hiring.",
        "rounds": ["aptitude", "coding", "hr"],
        "topics": ["arrays", "strings"],
        "notes": "A general starting point, not the process of any particular company. Check the job notice.",
    },
    {
        "id": "type-product",
        "name": "Product-based company",
        "description": "A general preparation track with more weight on data structures and algorithms.",
        "rounds": ["coding", "technical", "hr"],
        "topics": ["dynamic programming", "graphs", "trees", "hashing"],
        "notes": "A general starting point, not the process of any particular company. Check the job notice.",
    },
    {
        "id": "type-startup",
        "name": "Startup",
        "description": "A general preparation track centred on practical coding and your projects.",
        "rounds": ["coding", "technical", "hr"],
        "topics": ["arrays", "hashing", "strings"],
        "notes": "A general starting point, not the process of any particular company. Check the job notice.",
    },
)
