import unittest
from datetime import datetime, timedelta, timezone

import jwt
from flask import Flask

from backend import auth

SECRET = "test-secret-that-is-at-least-32-characters"


class TokenTests(unittest.TestCase):
    def setUp(self):
        self.app = Flask(__name__)
        self.app.config["SECRET_KEY"] = SECRET

    def user_for(self, token):
        headers = {"Cookie": f"{auth.COOKIE_NAME}={token}"}
        with self.app.test_request_context(headers=headers):
            return auth.current_user_id()

    def token(self, expires_in=timedelta(hours=1), key=SECRET, algorithm="HS256"):
        claims = {"sub": "7", "exp": datetime.now(timezone.utc) + expires_in}
        return jwt.encode(claims, key, algorithm=algorithm)

    def test_an_issued_token_identifies_the_user(self):
        with self.app.app_context():
            token = auth.issue_token(7)

        self.assertEqual(self.user_for(token), 7)

    def test_no_cookie_means_no_user(self):
        with self.app.test_request_context():
            self.assertIsNone(auth.current_user_id())

    def test_bad_tokens_are_refused(self):
        header, payload, signature = self.token().split(".")
        bad = {
            "expired": self.token(expires_in=timedelta(seconds=-1)),
            "wrong key": self.token(key="another-secret-that-is-32-characters-long"),
            "unsigned": self.token(key=None, algorithm="none"),
            "altered": f"{header}.{payload}.{'A' if signature[0] != 'A' else 'B'}{signature[1:]}",
            "no expiry": jwt.encode({"sub": "7"}, SECRET, algorithm="HS256"),
            "not a token": "hello",
        }
        for name, token in bad.items():
            with self.subTest(name):
                self.assertIsNone(self.user_for(token))
