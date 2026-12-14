"""Languages, starter code and answer checking for coding practice. No database."""

LANGUAGES = {
    "python": "Python",
    "javascript": "JavaScript",
    "java": "Java",
    "cpp": "C++",
}
MAX_CODE_LENGTH = 20000
MAX_CUSTOM_INPUT = 20000

STARTERS = {
    "python": (
        "import sys\n\n"
        "def main():\n"
        "    data = sys.stdin.read().split()\n"
        "    # Write your solution here and print the answer.\n\n"
        "main()\n"
    ),
    "javascript": (
        'const data = require("fs").readFileSync(0, "utf8").split(/\\s+/).filter(Boolean);\n'
        "// Write your solution here and print the answer.\n"
    ),
    "java": (
        "import java.util.*;\n\n"
        "public class Main {\n"
        "    public static void main(String[] args) {\n"
        "        Scanner in = new Scanner(System.in);\n"
        "        // Write your solution here and print the answer.\n"
        "    }\n"
        "}\n"
    ),
    "cpp": (
        "#include <bits/stdc++.h>\n"
        "using namespace std;\n\n"
        "int main() {\n"
        "    // Write your solution here and print the answer.\n"
        "}\n"
    ),
}


def normalize(output: str) -> str:
    """Trailing spaces and blank lines at the end do not count."""
    return "\n".join(line.rstrip() for line in output.replace("\r\n", "\n").split("\n")).rstrip("\n")


def judge(result: dict, expected: str) -> str:
    if result["status"] != "ok":
        return result["status"]
    return "accepted" if normalize(result["stdout"]) == normalize(expected) else "wrong_answer"
