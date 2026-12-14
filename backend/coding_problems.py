"""Built-in coding problems, all read from standard input and print the answer.

Sample outputs are written by hand. Outputs for the hidden tests are computed
by each problem's reference solver, and a unit test checks that the solver
agrees with the hand-written samples.
"""
import heapq
import random
from collections import Counter, deque


PROBLEMS = []


def _problem(problem_id, title, difficulty, topics, statement, input_format,
             output_format, samples, hidden):
    def register(solve):
        PROBLEMS.append({
            "id": problem_id,
            "title": title,
            "difficulty": difficulty,
            "topics": topics,
            "statement": statement,
            "input_format": input_format,
            "output_format": output_format,
            "samples": [{"input": given, "output": expected} for given, expected in samples],
            "hidden_inputs": hidden,
            "solve": solve,
        })
        return solve

    return register


def build_tests(problem: dict) -> list[dict]:
    return [
        {"input": given, "output": problem["solve"](given)}
        for given in problem["hidden_inputs"]
    ]


# ---- input helpers ---------------------------------------------------------

def _ints(text):
    return [int(item) for item in text.split()]


def _array(values):
    return f"{len(values)}\n{' '.join(map(str, values))}\n"


def _join(values):
    return " ".join(map(str, values))


def _random_values(seed, count, low, high):
    generator = random.Random(seed)
    return [generator.randint(low, high) for _ in range(count)]


def _random_word(seed, count, letters):
    generator = random.Random(seed)
    return "".join(generator.choice(letters) for _ in range(count))


def _grid(seed, rows, columns, wall_share):
    generator = random.Random(seed)
    lines = [
        "".join("#" if generator.random() < wall_share else "." for _ in range(columns))
        for _ in range(rows)
    ]
    return f"{rows} {columns}\n" + "\n".join(lines) + "\n"


def _tree(seed, size):
    generator = random.Random(seed)
    edges = [f"{generator.randint(1, node - 1)} {node}" for node in range(2, size + 1)]
    return f"{size}\n" + "".join(f"{edge}\n" for edge in edges)


ARRAY_INPUT = "The first line has n. The second line has n integers."


# ---- arrays and strings ----------------------------------------------------

@_problem(
    "array-sum", "Sum of the List", "easy", ["arrays"],
    "Print the sum of all the numbers in the list.\n\nConstraints: 1 <= n <= 100000, each value between -1000000000 and 1000000000.",
    ARRAY_INPUT, "One integer.",
    [("5\n1 2 3 4 5\n", "15"), ("3\n-4 4 -7\n", "-7")],
    [_array([0]), _array([1000000000] * 500), _array(_random_values(1, 5000, -10**9, 10**9))],
)
def _array_sum(text):
    return str(sum(_ints(text)[1:]))


@_problem(
    "second-largest", "Second Largest Value", "easy", ["arrays"],
    "Print the second largest distinct value in the list. If every value is the same, print NONE.\n\nConstraints: 1 <= n <= 100000.",
    ARRAY_INPUT, "One integer, or NONE.",
    [("5\n4 9 1 9 7\n", "7"), ("3\n2 2 2\n", "NONE")],
    [_array([5]), _array([-3, -1, -2]), _array([8, 8, 3]), _array(_random_values(2, 5000, -1000, 1000))],
)
def _second_largest(text):
    values = sorted(set(_ints(text)[1:]))
    return str(values[-2]) if len(values) > 1 else "NONE"


@_problem(
    "rotate-list", "Rotate to the Right", "easy", ["arrays"],
    "Rotate the list to the right by k positions and print it.\n\nConstraints: 1 <= n <= 100000, 0 <= k <= 1000000000.",
    "The first line has n and k. The second line has n integers.", "n integers separated by spaces.",
    [("5 2\n1 2 3 4 5\n", "4 5 1 2 3"), ("3 4\n7 8 9\n", "9 7 8")],
    ["1 100\n5\n", "4 0\n1 2 3 4\n", "4 4\n1 2 3 4\n",
     f"3000 1000000000\n{_join(_random_values(3, 3000, 0, 99))}\n"],
)
def _rotate(text):
    n, k, *values = _ints(text)
    k %= n
    return _join(values[n - k:] + values[:n - k])


@_problem(
    "reverse-words", "Reverse the Words", "easy", ["strings"],
    "Print the words of the line in reverse order, separated by single spaces.\n\nConstraints: the line has 1 to 100000 characters and at least one word.",
    "One line of words separated by spaces.", "The words in reverse order.",
    [("the quick brown fox\n", "fox brown quick the"), ("  hello   world  \n", "world hello")],
    ["one\n", "a b c d e f\n", " ".join(_random_word(i, 5, "abcde") for i in range(500)) + "\n"],
)
def _reverse_words(text):
    return " ".join(reversed(text.split()))


@_problem(
    "clean-palindrome", "Palindrome Check", "easy", ["strings", "two pointers"],
    "Ignoring spaces, punctuation and letter case, decide whether the line reads the same in both directions.\n\nConstraints: 1 to 100000 characters.",
    "One line of text.", "YES or NO.",
    [("Never odd or even\n", "YES"), ("hello, world\n", "NO")],
    ["a\n", "12321\n", "12345\n", "A man, a plan, a canal: Panama\n", "ab" * 2000 + "a\n", "ab" * 2000 + "\n"],
)
def _palindrome(text):
    cleaned = [char.lower() for char in text if char.isalnum()]
    return "YES" if cleaned == cleaned[::-1] else "NO"


@_problem(
    "anagram-pair", "Are They Anagrams?", "easy", ["strings", "hashing"],
    "Decide whether the two words use exactly the same letters the same number of times.\n\nConstraints: each word has 1 to 100000 lowercase letters.",
    "Two lines, one word each.", "YES or NO.",
    [("listen\nsilent\n", "YES"), ("apple\npaper\n", "NO")],
    ["a\na\n", "a\nb\n", "aab\nabb\n", "ab\nabc\n", _random_word(5, 4000, "abc") + "\n" + _random_word(5, 4000, "abc")[::-1] + "\n"],
)
def _anagram(text):
    first, second = text.split()
    return "YES" if Counter(first) == Counter(second) else "NO"


@_problem(
    "first-unique", "First Unrepeated Letter", "easy", ["strings", "hashing"],
    "Print the 1-based position of the first letter that appears only once. Print -1 if there is none.\n\nConstraints: 1 to 100000 lowercase letters.",
    "One word.", "One integer.",
    [("swiss\n", "2"), ("aabb\n", "-1")],
    ["z\n", "abcabc\n", "aabbc\n", _random_word(6, 3000, "ab") + "c" + _random_word(7, 50, "ab") + "\n"],
)
def _first_unique(text):
    word = text.strip()
    counts = Counter(word)
    return str(next((index + 1 for index, char in enumerate(word) if counts[char] == 1), -1))


@_problem(
    "pairs-with-sum", "Count Pairs With a Target Sum", "easy", ["arrays", "hashing"],
    "Count the pairs of positions i < j whose values add up to k.\n\nConstraints: 1 <= n <= 100000. An O(n^2) solution may be too slow.",
    "The first line has n and k. The second line has n integers.", "The number of pairs.",
    [("5 6\n1 5 3 3 2\n", "2"), ("4 2\n1 1 1 1\n", "6")],
    ["1 4\n2\n", "3 100\n1 2 3\n", "4 0\n-1 1 -1 1\n",
     f"5000 10\n{_join(_random_values(8, 5000, 0, 10))}\n"],
)
def _pairs(text):
    _, k, *values = _ints(text)
    seen, total = Counter(), 0
    for value in values:
        total += seen[k - value]
        seen[value] += 1
    return str(total)


@_problem(
    "move-zeros", "Zeros to the End", "easy", ["arrays", "two pointers"],
    "Move every zero to the end of the list, keeping the other values in their original order.\n\nConstraints: 1 <= n <= 100000.",
    ARRAY_INPUT, "n integers separated by spaces.",
    [("5\n0 1 0 3 12\n", "1 3 12 0 0"), ("2\n0 0\n", "0 0")],
    [_array([1]), _array([4, 5, 6]), _array([0, -1, 0, -2]), _array(_random_values(9, 4000, -2, 2))],
)
def _move_zeros(text):
    values = _ints(text)[1:]
    kept = [value for value in values if value]
    return _join(kept + [0] * (len(values) - len(kept)))


@_problem(
    "product-except-self", "Product of the Others", "medium", ["arrays", "prefix sums"],
    "For each position print the product of every other value, without using division.\n\nConstraints: 2 <= n <= 100000, values between -10 and 10, every answer fits in a 64-bit signed integer.",
    ARRAY_INPUT, "n integers separated by spaces.",
    [("4\n1 2 3 4\n", "24 12 8 6"), ("3\n0 4 5\n", "20 0 0")],
    [_array([2, 3]), _array([0, 0, 7]), _array([-1, 1, -1, 1, -1]), _array([2] * 30 + [1] * 200)],
)
def _product(text):
    values = _ints(text)[1:]
    result = [1] * len(values)
    running = 1
    for index, value in enumerate(values):
        result[index] = running
        running *= value
    running = 1
    for index in range(len(values) - 1, -1, -1):
        result[index] *= running
        running *= values[index]
    return _join(result)


@_problem(
    "subarray-sum-count", "Subarrays With Sum K", "medium", ["prefix sums", "hashing"],
    "Count the contiguous, non-empty parts of the list whose sum is exactly k. Values may be negative.\n\nConstraints: 1 <= n <= 100000.",
    "The first line has n and k. The second line has n integers.", "The number of such parts.",
    [("3 2\n1 1 1\n", "2"), ("5 3\n1 2 -1 1 2\n", "3")],
    ["1 5\n5\n", "3 0\n0 0 0\n", f"5000 7\n{_join(_random_values(10, 5000, -5, 5))}\n"],
)
def _subarray_count(text):
    _, k, *values = _ints(text)
    seen, total, running = Counter({0: 1}), 0, 0
    for value in values:
        running += value
        total += seen[running - k]
        seen[running] += 1
    return str(total)


@_problem(
    "longest-unique-substring", "Longest Run Without Repeats", "medium", ["sliding window", "strings"],
    "Print the length of the longest substring in which no character repeats.\n\nConstraints: 1 to 100000 lowercase letters.",
    "One word.", "One integer.",
    [("abcabcbb\n", "3"), ("bbbb\n", "1")],
    ["a\n", "abcdefg\n", "pwwkew\n", "abba\n", _random_word(11, 5000, "abcdefghij") + "\n"],
)
def _longest_unique(text):
    last, start, best = {}, 0, 0
    for index, char in enumerate(text.strip()):
        if last.get(char, -1) >= start:
            start = last[char] + 1
        last[char] = index
        best = max(best, index - start + 1)
    return str(best)


@_problem(
    "widest-container", "Largest Water Container", "medium", ["two pointers"],
    "Each number is the height of a wall standing one unit apart from the next. Pick two walls so the water held between them is as large as possible, and print that amount (width times the shorter height).\n\nConstraints: 2 <= n <= 100000.",
    ARRAY_INPUT, "One integer.",
    [("9\n1 8 6 2 5 4 8 3 7\n", "49"), ("2\n1 1\n", "1")],
    [_array([0, 5]), _array([5, 4, 3, 2, 1]), _array(_random_values(12, 5000, 0, 10000))],
)
def _container(text):
    heights = _ints(text)[1:]
    left, right, best = 0, len(heights) - 1, 0
    while left < right:
        best = max(best, (right - left) * min(heights[left], heights[right]))
        if heights[left] < heights[right]:
            left += 1
        else:
            right -= 1
    return str(best)


@_problem(
    "zero-triplets", "Triplets That Sum to Zero", "medium", ["two pointers", "sorting"],
    "Count the different value triplets (a, b, c) taken from three different positions with a + b + c = 0. Triplets with the same values count once.\n\nConstraints: 3 <= n <= 3000.",
    ARRAY_INPUT, "The number of different triplets.",
    [("6\n-1 0 1 2 -1 -4\n", "2"), ("3\n1 2 3\n", "0")],
    [_array([0, 0, 0, 0]), _array([-2, 1, 1]), _array(_random_values(13, 600, -100, 100))],
)
def _triplets(text):
    values = sorted(_ints(text)[1:])
    found = set()
    for index, first in enumerate(values):
        left, right = index + 1, len(values) - 1
        while left < right:
            total = first + values[left] + values[right]
            if total < 0:
                left += 1
            elif total > 0:
                right -= 1
            else:
                found.add((first, values[left], values[right]))
                left += 1
                right -= 1
    return str(len(found))


@_problem(
    "trapped-water", "Trapped Rain Water", "hard", ["two pointers", "arrays"],
    "Each number is the height of a bar of width 1. Print how many units of water are held between the bars after rain.\n\nConstraints: 1 <= n <= 100000.",
    ARRAY_INPUT, "One integer.",
    [("12\n0 1 0 2 1 0 1 3 2 1 2 1\n", "6"), ("3\n3 2 1\n", "0")],
    [_array([4]), _array([5, 0, 0, 5]), _array([4, 2, 0, 3, 2, 5]), _array(_random_values(14, 5000, 0, 1000))],
)
def _rain(text):
    heights = _ints(text)[1:]
    left, right = 0, len(heights) - 1
    left_max = right_max = total = 0
    while left <= right:
        if left_max <= right_max:
            left_max = max(left_max, heights[left])
            total += left_max - heights[left]
            left += 1
        else:
            right_max = max(right_max, heights[right])
            total += right_max - heights[right]
            right -= 1
    return str(total)


# ---- stacks, queues, searching, sorting ------------------------------------

@_problem(
    "balanced-brackets", "Balanced Brackets", "easy", ["stack"],
    "Decide whether every bracket in the string is closed by the same kind of bracket in the right order.\n\nConstraints: 1 to 100000 characters from ()[]{}.",
    "One line of brackets.", "YES or NO.",
    [("{[()()]}\n", "YES"), ("([)]\n", "NO")],
    ["(\n", ")\n", "()[]{}\n", "(((((\n", "(" * 3000 + ")" * 3000 + "\n", "[" * 100 + "]" * 99 + "\n"],
)
def _brackets(text):
    pairs, stack = {")": "(", "]": "[", "}": "{"}, []
    for char in text.strip():
        if char not in pairs:
            stack.append(char)
        elif not stack or stack.pop() != pairs[char]:
            return "NO"
    return "NO" if stack else "YES"


@_problem(
    "next-greater", "Next Greater Value", "medium", ["stack"],
    "For each value print the first larger value to its right, or -1 if there is none.\n\nConstraints: 1 <= n <= 100000, values are not negative.",
    ARRAY_INPUT, "n integers separated by spaces.",
    [("4\n4 5 2 25\n", "5 25 25 -1"), ("3\n3 2 1\n", "-1 -1 -1")],
    [_array([7]), _array([1, 2, 3, 4]), _array([2, 2, 2, 3]), _array(_random_values(15, 5000, 0, 10000))],
)
def _next_greater(text):
    values = _ints(text)[1:]
    result, waiting = [-1] * len(values), []
    for index, value in enumerate(values):
        while waiting and values[waiting[-1]] < value:
            result[waiting.pop()] = value
        waiting.append(index)
    return _join(result)


@_problem(
    "window-maximum", "Sliding Window Maximum", "hard", ["queue", "sliding window"],
    "Print the largest value in every window of k neighbouring values, from left to right.\n\nConstraints: 1 <= k <= n <= 100000.",
    "The first line has n and k. The second line has n integers.", "n - k + 1 integers separated by spaces.",
    [("8 3\n1 3 -1 -3 5 3 6 7\n", "3 3 5 5 6 7"), ("2 1\n4 2\n", "4 2")],
    ["1 1\n-5\n", "4 4\n1 9 2 3\n", f"5000 100\n{_join(_random_values(16, 5000, -10000, 10000))}\n"],
)
def _window(text):
    _, k, *values = _ints(text)
    queue, result = deque(), []
    for index, value in enumerate(values):
        while queue and values[queue[-1]] <= value:
            queue.pop()
        queue.append(index)
        if queue[0] <= index - k:
            queue.popleft()
        if index >= k - 1:
            result.append(values[queue[0]])
    return _join(result)


@_problem(
    "binary-search", "Find the Position", "easy", ["binary search"],
    "The list is sorted and has no repeated values. Print the 1-based position of x, or -1 if it is not there.\n\nConstraints: 1 <= n <= 100000.",
    "The first line has n and x. The second line has n integers in increasing order.", "One integer.",
    [("5 7\n1 3 5 7 9\n", "4"), ("3 4\n1 3 5\n", "-1")],
    ["1 1\n1\n", "1 0\n1\n", "4 1\n1 2 3 4\n", "4 4\n1 2 3 4\n", f"3000 4000\n{_join(range(0, 9000, 3))}\n",
     f"3000 6000\n{_join(range(0, 9000, 3))}\n"],
)
def _binary_search(text):
    _, x, *values = _ints(text)
    return str(values.index(x) + 1 if x in values else -1)


@_problem(
    "first-and-last", "First and Last Occurrence", "medium", ["binary search"],
    "The list is sorted in non-decreasing order. Print the 1-based first and last positions of x, or -1 -1 if it is missing.\n\nConstraints: 1 <= n <= 100000. Aim for O(log n) per search.",
    "The first line has n and x. The second line has n integers.", "Two integers.",
    [("6 8\n5 7 7 8 8 10\n", "4 5"), ("3 6\n5 7 9\n", "-1 -1")],
    ["1 2\n2\n", "5 2\n2 2 2 2 2\n", "4 9\n1 2 3 9\n",
     f"5000 25\n{_join(sorted(_random_values(17, 5000, 0, 50)))}\n"],
)
def _first_last(text):
    _, x, *values = _ints(text)
    if x not in values:
        return "-1 -1"
    first = values.index(x)
    return f"{first + 1} {first + values.count(x)}"


@_problem(
    "shipping-capacity", "Smallest Truck Capacity", "medium", ["binary search"],
    "Parcels must be shipped in the given order within d days, one truck trip per day. Print the smallest truck capacity that makes this possible.\n\nConstraints: 1 <= d <= n <= 50000, weights between 1 and 500.",
    "The first line has n and d. The second line has the n weights.", "One integer.",
    [("10 5\n1 2 3 4 5 6 7 8 9 10\n", "15"), ("3 3\n3 2 2\n", "3")],
    ["1 1\n500\n", "5 1\n1 2 3 4 5\n", f"3000 50\n{_join(_random_values(18, 3000, 1, 500))}\n"],
)
def _shipping(text):
    _, days, *weights = _ints(text)
    low, high = max(weights), sum(weights)
    while low < high:
        capacity = (low + high) // 2
        used, load = 1, 0
        for weight in weights:
            if load + weight > capacity:
                used, load = used + 1, 0
            load += weight
        if used <= days:
            high = capacity
        else:
            low = capacity + 1
    return str(low)


@_problem(
    "merge-intervals", "Merge Overlapping Intervals", "medium", ["sorting"],
    "Merge all intervals that overlap or touch, and print the result sorted by start.\n\nConstraints: 1 <= n <= 100000, 0 <= start <= end.",
    "The first line has n. Each of the next n lines has a start and an end.", "One merged interval per line.",
    [("4\n1 3\n8 10\n2 6\n15 18\n", "1 6\n8 10\n15 18"), ("2\n1 4\n4 5\n", "1 5")],
    ["1\n5 5\n", "3\n1 10\n2 3\n4 5\n", "3\n5 6\n3 4\n1 2\n",
     "1000\n" + "".join(f"{a} {a + b}\n" for a, b in zip(_random_values(19, 1000, 0, 5000), _random_values(20, 1000, 0, 5)))],
)
def _merge(text):
    values = _ints(text)[1:]
    merged = []
    for start, end in sorted(zip(values[::2], values[1::2])):
        if merged and start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return "\n".join(f"{start} {end}" for start, end in merged)


# ---- recursion and backtracking --------------------------------------------

@_problem(
    "all-subsets", "List Every Subset", "medium", ["recursion"],
    "Given n different letters in alphabetical order, print every non-empty subset as a word with its letters in order. Print the words in dictionary order, one per line.\n\nConstraints: 1 <= n <= 12.",
    "One word of different lowercase letters in alphabetical order.", "2^n - 1 lines.",
    [("abc\n", "a\nab\nabc\nac\nb\nbc\nc"), ("z\n", "z")],
    ["ab\n", "bdfh\n", "abcdefghij\n"],
)
def _subsets(text):
    letters, result = text.strip(), []

    def extend(prefix, start):
        for index in range(start, len(letters)):
            result.append(prefix + letters[index])
            extend(prefix + letters[index], index + 1)

    extend("", 0)
    return "\n".join(result)


@_problem(
    "queens-count", "Count the Queen Placements", "hard", ["recursion", "backtracking"],
    "Count the ways to place n queens on an n by n board so that no two attack each other.\n\nConstraints: 1 <= n <= 10.",
    "One integer n.", "The number of placements.",
    [("4\n", "2"), ("1\n", "1")],
    ["2\n", "3\n", "5\n", "6\n", "8\n", "10\n"],
)
def _queens(text):
    size = int(text)

    def place(row, columns, down, up):
        if row == size:
            return 1
        return sum(
            place(row + 1, columns | {column}, down | {row - column}, up | {row + column})
            for column in range(size)
            if column not in columns and row - column not in down and row + column not in up
        )

    return str(place(0, frozenset(), frozenset(), frozenset()))


# ---- trees and graphs ------------------------------------------------------

def _tree_levels(text):
    size, *values = _ints(text)
    children = [[] for _ in range(size + 1)]
    for parent, child in zip(values[::2], values[1::2]):
        children[parent].append(child)
    levels, current = [], [1]
    while current:
        levels.append(current)
        current = [child for node in current for child in children[node]]
    return levels


TREE_INPUT = "The first line has n. Each of the next n - 1 lines has a parent and its child. Node 1 is the root."


@_problem(
    "tree-height", "Height of the Tree", "easy", ["trees"],
    "Print the number of nodes on the longest path from the root down to a leaf.\n\nConstraints: 1 <= n <= 100000.",
    TREE_INPUT, "One integer.",
    [("5\n1 2\n1 3\n2 4\n4 5\n", "4"), ("1\n", "1")],
    ["4\n1 2\n1 3\n1 4\n", "2000\n" + "".join(f"{i} {i + 1}\n" for i in range(1, 2000)), _tree(21, 3000)],
)
def _height(text):
    return str(len(_tree_levels(text)))


@_problem(
    "level-sums", "Sum of Each Level", "medium", ["trees", "breadth-first search"],
    "For each depth of the tree, starting at the root, print the sum of the node numbers at that depth.\n\nConstraints: 1 <= n <= 100000.",
    TREE_INPUT, "One sum per line, root level first.",
    [("5\n1 2\n1 3\n2 4\n3 5\n", "1\n5\n9"), ("1\n", "1")],
    ["3\n1 2\n2 3\n", _tree(22, 50), _tree(23, 3000)],
)
def _level_sums(text):
    return "\n".join(str(sum(level)) for level in _tree_levels(text))


def _grid_rows(text):
    return text.split()[2:]


def _neighbours(rows, row, column):
    for next_row, next_column in ((row + 1, column), (row - 1, column), (row, column + 1), (row, column - 1)):
        if 0 <= next_row < len(rows) and 0 <= next_column < len(rows[0]) and rows[next_row][next_column] == ".":
            yield next_row, next_column


GRID_INPUT = "The first line has the number of rows and columns. Each next line is a row of '.' (open) and '#' (blocked)."


@_problem(
    "open-regions", "Count the Open Regions", "medium", ["graphs", "depth-first search"],
    "Count the groups of open cells connected up, down, left or right.\n\nConstraints: 1 <= rows, columns <= 300.",
    GRID_INPUT, "One integer.",
    [("3 4\n..#.\n.#..\n##..\n", "2"), ("1 3\n###\n", "0")],
    ["1 1\n.\n", "3 3\n.#.\n#.#\n.#.\n", _grid(24, 60, 60, 0.45), _grid(25, 100, 100, 0.3)],
)
def _regions(text):
    rows, seen, count = _grid_rows(text), set(), 0
    for row, line in enumerate(rows):
        for column, cell in enumerate(line):
            if cell != "." or (row, column) in seen:
                continue
            count += 1
            stack = [(row, column)]
            seen.add((row, column))
            while stack:
                for item in _neighbours(rows, *stack.pop()):
                    if item not in seen:
                        seen.add(item)
                        stack.append(item)
    return str(count)


@_problem(
    "grid-shortest-path", "Shortest Way Through the Grid", "medium", ["graphs", "breadth-first search"],
    "Starting at the top-left cell, print the fewest moves needed to reach the bottom-right cell, moving up, down, left or right through open cells. Print -1 if it cannot be reached.\n\nConstraints: 1 <= rows, columns <= 300.",
    GRID_INPUT, "One integer.",
    [("3 3\n...\n##.\n...\n", "4"), ("2 2\n.#\n#.\n", "-1")],
    ["1 1\n.\n", "1 1\n#\n", "1 5\n.....\n", _grid(26, 40, 40, 0.15), _grid(27, 120, 120, 0.2)],
)
def _shortest_grid(text):
    rows = _grid_rows(text)
    goal = (len(rows) - 1, len(rows[0]) - 1)
    if rows[0][0] != "." or rows[goal[0]][goal[1]] != ".":
        return "-1"
    queue, distance = deque([(0, 0)]), {(0, 0): 0}
    while queue:
        cell = queue.popleft()
        for item in _neighbours(rows, *cell):
            if item not in distance:
                distance[item] = distance[cell] + 1
                queue.append(item)
    return str(distance.get(goal, -1))


def _random_order_edges(seed, size, count, cycle):
    generator = random.Random(seed)
    edges = []
    for _ in range(count):
        low, high = sorted(generator.sample(range(1, size + 1), 2))
        edges.append((low, high))
    if cycle:
        edges += [(1, 2), (2, 3), (3, 1)]
    return f"{size} {len(edges)}\n" + "".join(f"{a} {b}\n" for a, b in edges)


@_problem(
    "course-order", "Can Every Course Be Finished?", "medium", ["graphs", "topological sort"],
    "A line 'a b' means course a must be finished before course b. Decide whether all courses can be finished.\n\nConstraints: 1 <= n <= 100000, 0 <= m <= 100000.",
    "The first line has n and m. Each of the next m lines has a and b.", "YES or NO.",
    [("3 2\n1 2\n2 3\n", "YES"), ("2 2\n1 2\n2 1\n", "NO")],
    ["1 0\n", "1 1\n1 1\n", "4 4\n1 2\n1 3\n2 4\n3 4\n",
     _random_order_edges(28, 800, 1500, False), _random_order_edges(29, 800, 1500, True)],
)
def _courses(text):
    size, _, *values = _ints(text)
    following, waiting = [[] for _ in range(size + 1)], [0] * (size + 1)
    for first, second in zip(values[::2], values[1::2]):
        following[first].append(second)
        waiting[second] += 1
    ready = [node for node in range(1, size + 1) if not waiting[node]]
    done = 0
    while ready:
        node = ready.pop()
        done += 1
        for item in following[node]:
            waiting[item] -= 1
            if not waiting[item]:
                ready.append(item)
    return "YES" if done == size else "NO"


def _weighted(seed, size, count):
    generator = random.Random(seed)
    edges = [(node, generator.randint(1, node - 1), generator.randint(1, 100)) for node in range(2, size + 1)]
    for _ in range(count):
        first, second = generator.sample(range(1, size + 1), 2)
        edges.append((first, second, generator.randint(1, 100)))
    return f"{size} {len(edges)}\n" + "".join(f"{a} {b} {w}\n" for a, b, w in edges)


@_problem(
    "cheapest-route", "Cheapest Route", "hard", ["graphs", "shortest path"],
    "Roads run both ways and each has a positive cost. Print the lowest total cost from city 1 to city n, or -1 if there is no route.\n\nConstraints: 1 <= n <= 100000, 0 <= m <= 200000.",
    "The first line has n and m. Each of the next m lines has a, b and the cost.", "One integer.",
    [("4 4\n1 2 1\n2 4 7\n1 3 2\n3 4 3\n", "5"), ("3 1\n1 2 4\n", "-1")],
    ["1 0\n", "2 2\n1 2 9\n1 2 3\n", _weighted(30, 200, 100), _weighted(31, 1500, 3000)],
)
def _cheapest(text):
    size, _, *values = _ints(text)
    roads = [[] for _ in range(size + 1)]
    for a, b, cost in zip(values[::3], values[1::3], values[2::3]):
        roads[a].append((b, cost))
        roads[b].append((a, cost))
    best, queue = {1: 0}, [(0, 1)]
    while queue:
        total, node = heapq.heappop(queue)
        if total > best[node]:
            continue
        for other, cost in roads[node]:
            if other not in best or total + cost < best[other]:
                best[other] = total + cost
                heapq.heappush(queue, (total + cost, other))
    return str(best.get(size, -1))


# ---- dynamic programming ---------------------------------------------------

@_problem(
    "stair-ways", "Ways to Climb the Stairs", "easy", ["dynamic programming"],
    "You climb 1, 2 or 3 steps at a time. Print the number of ways to climb n steps, modulo 1000000007.\n\nConstraints: 1 <= n <= 100000.",
    "One integer n.", "One integer.",
    [("3\n", "4"), ("4\n", "7")],
    ["1\n", "2\n", "10\n", "1000\n", "100000\n"],
)
def _stairs(text):
    ways = (1, 0, 0)
    for _ in range(int(text)):
        ways = (sum(ways) % 1_000_000_007, ways[0], ways[1])
    return str(ways[0])


@_problem(
    "max-subarray", "Best Contiguous Sum", "medium", ["dynamic programming", "arrays"],
    "Print the largest sum of a contiguous, non-empty part of the list.\n\nConstraints: 1 <= n <= 100000.",
    ARRAY_INPUT, "One integer.",
    [("9\n-2 1 -3 4 -1 2 1 -5 4\n", "6"), ("3\n-5 -1 -8\n", "-1")],
    [_array([7]), _array([1, 2, 3]), _array(_random_values(32, 5000, -1000, 1000))],
)
def _max_subarray(text):
    best = current = None
    for value in _ints(text)[1:]:
        current = value if current is None else max(value, current + value)
        best = current if best is None else max(best, current)
    return str(best)


@_problem(
    "fewest-coins", "Fewest Coins", "medium", ["dynamic programming"],
    "Using any number of each coin, print the fewest coins that add up to the amount, or -1 if it cannot be made.\n\nConstraints: 1 <= n <= 100 coins, 0 <= amount <= 10000.",
    "The first line has n and the amount. The second line has the n coin values.", "One integer.",
    [("3 11\n1 2 5\n", "3"), ("1 3\n2\n", "-1")],
    ["1 0\n1\n", "3 6\n1 3 4\n", "3 30\n25 10 1\n", "4 9999\n7 11 13 29\n", "2 10000\n3 7\n"],
)
def _coins(text):
    _, amount, *coins = _ints(text)
    best = [0] + [float("inf")] * amount
    for total in range(1, amount + 1):
        best[total] = min((best[total - coin] + 1 for coin in coins if coin <= total), default=float("inf"))
    return str(best[amount] if best[amount] != float("inf") else -1)


@_problem(
    "common-subsequence", "Longest Common Subsequence", "medium", ["dynamic programming", "strings"],
    "Print the length of the longest sequence of letters that appears in both words in the same order, not necessarily next to each other.\n\nConstraints: 1 to 2000 lowercase letters each.",
    "Two lines, one word each.", "One integer.",
    [("abcde\nace\n", "3"), ("abc\nxyz\n", "0")],
    ["a\na\n", "aaaa\naa\n", "programming\ngaming\n",
     _random_word(33, 600, "abcd") + "\n" + _random_word(34, 600, "abcd") + "\n"],
)
def _lcs(text):
    first, second = text.split()
    row = [0] * (len(second) + 1)
    for char in first:
        diagonal = 0
        for index, other in enumerate(second, 1):
            diagonal, row[index] = row[index], diagonal + 1 if char == other else max(row[index], row[index - 1])
    return str(row[-1])


@_problem(
    "knapsack", "Pack the Bag", "medium", ["dynamic programming"],
    "Each item has a weight and a value and can be taken at most once. Print the highest total value that fits in the bag.\n\nConstraints: 1 <= n <= 100, 1 <= capacity <= 10000.",
    "The first line has n and the capacity. Each of the next n lines has a weight and a value.", "One integer.",
    [("3 50\n10 60\n20 100\n30 120\n", "220"), ("1 5\n6 10\n", "0")],
    ["2 10\n10 1\n5 5\n", "4 7\n1 1\n3 4\n4 5\n5 7\n",
     "100 3000\n" + "".join(f"{w} {v}\n" for w, v in zip(_random_values(35, 100, 1, 200), _random_values(36, 100, 1, 1000)))],
)
def _knapsack(text):
    _, capacity, *values = _ints(text)
    best = [0] * (capacity + 1)
    for weight, value in zip(values[::2], values[1::2]):
        for room in range(capacity, weight - 1, -1):
            best[room] = max(best[room], best[room - weight] + value)
    return str(best[capacity])


@_problem(
    "edit-distance", "Fewest Edits", "hard", ["dynamic programming", "strings"],
    "Print the fewest single-letter insertions, deletions or replacements that turn the first word into the second.\n\nConstraints: 1 to 2000 lowercase letters each.",
    "Two lines, one word each.", "One integer.",
    [("horse\nros\n", "3"), ("abc\nabc\n", "0")],
    ["a\nb\n", "intention\nexecution\n", "aaaa\na\n",
     _random_word(37, 500, "abc") + "\n" + _random_word(38, 450, "abc") + "\n"],
)
def _edit_distance(text):
    first, second = text.split()
    row = list(range(len(second) + 1))
    for count, char in enumerate(first, 1):
        diagonal, row[0] = row[0], count
        for index, other in enumerate(second, 1):
            diagonal, row[index] = row[index], min(row[index] + 1, row[index - 1] + 1, diagonal + (char != other))
    return str(row[-1])
