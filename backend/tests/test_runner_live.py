"""Runs programs in the real sandbox. Skipped when the runner is not reachable."""
import unittest

from backend import runner_client


@unittest.skipUnless(runner_client.available(), "code runner is not running")
class SandboxTests(unittest.TestCase):
    def run_one(self, language, code, stdin="", **options):
        response = runner_client.run(language, code, [stdin], **options)
        self.assertNotIn("compile_error", response, response.get("compile_error"))
        return response["results"][0]

    def test_every_language_reads_input_and_prints(self):
        programs = {
            "python": "print(int(input()) * 2)",
            "javascript": "console.log(Number(require('fs').readFileSync(0, 'utf8')) * 2)",
            "cpp": "#include <iostream>\nint main(){int n; std::cin>>n; std::cout<<n*2;}",
            "java": "public class Main { public static void main(String[] a) {"
                    " System.out.println(new java.util.Scanner(System.in).nextInt() * 2); } }",
        }
        for language, code in programs.items():
            with self.subTest(language):
                result = self.run_one(language, code, "21\n")
                self.assertEqual((result["status"], result["stdout"].strip()), ("ok", "42"), result["stderr"])

    def test_compile_and_runtime_errors(self):
        self.assertIn("compile_error", runner_client.run("cpp", "int main(", [""]))
        self.assertEqual(self.run_one("python", "raise SystemExit(3)")["status"], "runtime_error")

    def test_endless_loop_is_stopped(self):
        self.assertEqual(self.run_one("python", "while True: pass", time_limit=1)["status"], "time_limit")

    def test_output_flood_is_stopped(self):
        result = self.run_one("python", "while True: print('x' * 1000)", time_limit=2)
        self.assertIn(result["status"], ("output_limit", "time_limit"))
        self.assertLessEqual(len(result["stdout"]), 64 * 1024)

    def test_memory_and_process_floods_do_not_stop_the_runner(self):
        self.run_one("python", "a = []\nwhile True: a.append(bytearray(10**7))", time_limit=3)
        self.run_one("python", "import os\nwhile True:\n try: os.fork()\n except OSError: pass", time_limit=1)

        # Java needs many threads, so it fails if dead processes were left behind.
        java = "public class Main { public static void main(String[] a) { System.out.println(1); } }"
        result = self.run_one("java", java)
        self.assertEqual(result["status"], "ok", result["stderr"])

    def test_no_network_and_nowhere_to_write_outside_temp(self):
        probe = (
            "import os, socket\n"
            "def attempt(action):\n"
            "    try:\n        action()\n        return 'allowed'\n"
            "    except OSError:\n        return 'blocked'\n"
            "print(attempt(lambda: socket.create_connection(('1.1.1.1', 80), 1)))\n"
            "print(attempt(lambda: open('/runner/x', 'w')))\n"
            "print(attempt(lambda: os.listdir('/sock')))\n"
            "print(os.getuid())\n"
        )
        self.assertEqual(
            self.run_one("python", probe)["stdout"].split(),
            ["blocked", "blocked", "blocked", "10001"],
        )

    def test_files_do_not_survive_to_the_next_job(self):
        self.run_one("python", "import os\nos.mkdir('/tmp/keep', 0o000)\nopen('/tmp/note', 'w').write('x')")
        result = self.run_one("python", "import os\nprint(os.path.exists('/tmp/note'), os.path.exists('/tmp/keep'))")

        self.assertEqual(result["stdout"].strip(), "False False")


if __name__ == "__main__":
    unittest.main()
