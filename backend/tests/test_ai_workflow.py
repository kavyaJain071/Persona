import unittest

from pydantic import BaseModel

from backend.ai_workflow import generate_output


class Output(BaseModel):
    value: int


class FlakyGraph:
    def __init__(self, failures):
        self.failures = failures
        self.calls = 0

    def invoke(self, state):
        self.calls += 1
        if self.calls <= self.failures:
            raise ValueError("bad model output")
        return {"validated_output": Output(value=1)}


class GenerationRetryTests(unittest.TestCase):
    def test_retries_once_after_invalid_output(self):
        graph = FlakyGraph(failures=1)

        self.assertEqual(generate_output(graph, "prompt", Output), {"value": 1})
        self.assertEqual(graph.calls, 2)

    def test_gives_up_after_the_second_failure(self):
        graph = FlakyGraph(failures=5)

        with self.assertRaises(ValueError):
            generate_output(graph, "prompt", Output)
        self.assertEqual(graph.calls, 2)


if __name__ == "__main__":
    unittest.main()
