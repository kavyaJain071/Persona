import { useState, useEffect } from 'react'
import './App.css'
import Navbar from './components/Navbar'
import InterviewPage from './components/InterviewPage'
import Feedback from './components/Feedback'
import Login from './components/Login'
import InterviewGrid from './components/InterviewGrid'
import Register from './components/Register'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { UserProvider } from './context/UserContext'
import { useNavigate } from "react-router-dom";

function App() {
  const navigate = useNavigate();

  const [userId, setUserId] = useState(() => {
    const localUserId = localStorage.getItem('userid');
    return localUserId? JSON.parse(localUserId) : -1; 
  });

  const [userName, setUserName] = useState(() => {
    const localUserName = localStorage.getItem('username');
    return localUserName? JSON.parse(localUserName) : "";
  });

  const [admin, setAdmin] = useState(() => {
    const localAdmin = localStorage.getItem('admin');
    return localAdmin? JSON.parse(localAdmin) : false;
  });


  useEffect(() => {
    if (localStorage.getItem("userid") === "-1" || !localStorage.getItem("userid") || !localStorage.getItem("username") || !localStorage.getItem("admin")){
      navigate("/login");
    }
  },[]);




  const feed = [
    {
        "question": "Explain the difference between a list and a tuple in Python, and provide a scenario where one would be preferred over the other.",
        "score": 0,
        "markdown_feedback": "# Question 1: Lists vs. Tuples\n\n### Understanding the Core Concepts\n\nThe candidate indicated they do not know the answer to this fundamental Python question.\n\n### Key Differences (for future reference):\n\n*   **Mutability:** Lists are **mutable** (can be changed after creation), while tuples are **immutable** (cannot be changed after creation).\n*   **Syntax:** Lists use square brackets `[]`, while tuples use parentheses `()`.\n*   **Performance:** Tuples are generally slightly more memory-efficient and faster than lists due to their immutability.\n\n### Scenarios:\n\n*   **Lists are preferred for:**\n    *   Storing collections of items that need to be modified, added to, or removed from.\n    *   When the order of elements might change.\n    *   Example: A shopping cart, a list of user inputs.\n\n*   **Tuples are preferred for:**\n    *   Storing collections of items that should not change (e.g., coordinates, database records).\n    *   When you need a sequence that can be used as a dictionary key (since dictionary keys must be immutable).\n    *   Returning multiple values from a function.\n    *   Example: Representing a point in 2D space `(x, y)`, storing configuration settings that should remain constant.\n\n# Score: 0/5"
    },
    {
        "question": "Describe the Global Interpreter Lock (GIL) in Python and discuss its implications for multi-threaded and multi-process programming.",
        "score": 0,
        "markdown_feedback": "# Question 2: The Global Interpreter Lock (GIL)\n\n### No Answer Provided\n\nThe candidate did not provide any answer for this question.\n\n### Understanding the GIL:\n\nThe Global Interpreter Lock (GIL) is a mutex (or lock) that protects access to Python objects, preventing multiple native threads from executing Python bytecodes at the same time within a single process. This is a crucial concept in Python's concurrency model.\n\n### Implications:\n\n*   **Multi-threaded Programming:**\n    *   For **CPU-bound tasks** (tasks that spend most of their time performing computations), the GIL can severely limit the performance benefits of using multiple threads. Even on multi-core processors, only one thread can execute Python bytecode at a time, leading to **no true parallelism** for CPU-bound work.\n    *   For **I/O-bound tasks** (tasks that spend most of their time waiting for external operations like network requests or disk I/O), threading can still be effective. The GIL is released by Python threads when they are performing I/O operations, allowing other threads to run.\n\n*   **Multi-process Programming:**\n    *   Multi-processing **bypasses the GIL** because each process has its own Python interpreter and memory space. This means that multi-processing is the standard way to achieve true parallelism for CPU-bound tasks in Python.\n    *   However, inter-process communication (IPC) between processes is generally more complex and resource-intensive than inter-thread communication within a single process.\n\n# Score: 0/5"
    },
    {
        "question": "What is a decorator in Python? Provide a simple example of a decorator you might use and explain its purpose.",
        "score": 0,
        "markdown_feedback": "# Question 3: Python Decorators\n\n### No Answer Provided\n\nThe candidate did not provide an answer for this question.\n\n### Understanding Decorators:\n\nA decorator in Python is a design pattern that allows you to add new functionality to an existing function or method without modifying its structure. Decorators are a form of metaprogramming.\n\nSyntactically, a decorator is a callable that takes another function as an argument and returns another function. This is often achieved using the `@decorator_name` syntax placed directly above the function definition.\n\n### Simple Example and Purpose:\n\n**Example: A timing decorator**\n\n```python\nimport time\n\ndef timer(func):\n    def wrapper(*args, **kwargs):\n        start_time = time.time()\n        result = func(*args, **kwargs)\n        end_time = time.time()\n        print(f\"'{func.__name__}' executed in {end_time - start_time:.4f} seconds\")\n        return result\n    return wrapper\n\n@timer\ndef calculate_sum(n):\n    total = 0\n    for i in range(n):\n        total += i\n    return total\n\ncalculate_sum(1000000)\n```\n\n**Purpose of this decorator:**\n\n*   **Measure Execution Time:** The `timer` decorator automatically measures how long the `calculate_sum` function takes to execute.\n*   **Non-intrusive:** It adds this timing functionality without altering the core logic of the `calculate_sum` function itself.\n*   **Reusability:** This decorator can be applied to any other function to easily measure its performance.\n\nThis is just one example; decorators are widely used for logging, access control, instrumentation, and more.\n\n# Score: 0/5"
    }
]
  return (
    <UserProvider value={{ userId, setUserId, userName, setUserName, admin, setAdmin }}>
    
      <Routes>
          <Route path='/register' element={<Register />} />
          <Route path='/login' element={<Login />} />
          <Route path='/' element={<><Navbar /> <InterviewGrid /></>} />
          <Route path='/interview/:id' element={<><Navbar /> <InterviewPage /></>} />
          <Route path='/feedback/:sessionId' element={<><Navbar /> <Feedback user_id={userId}/></>} />
      </Routes>

    </UserProvider>
  )
}

export default App
