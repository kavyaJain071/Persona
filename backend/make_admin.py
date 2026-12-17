"""Grant or remove admin rights: python -m backend.make_admin <username> [--revoke]

This is the only way to become an admin; no web route can set it.
"""
import sys

from .database import users


def main(arguments: list[str]) -> int:
    revoke = "--revoke" in arguments
    names = [item for item in arguments if item != "--revoke"]
    if len(names) != 1:
        print(__doc__)
        return 2
    result = users.update_one({"username": names[0]}, {"$set": {"admin": not revoke}})
    if not result.matched_count:
        print(f"No account named {names[0]!r}. Register it on the site first.")
        return 1
    print(f"{names[0]} is {'no longer' if revoke else 'now'} an admin.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
