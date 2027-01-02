import os
import unittest
from unittest.mock import patch

import server


class AiServiceTests(unittest.TestCase):
    def test_normalize_winter_rejects_non_snowman(self):
        self.assertIsNone(server.normalize_winter_result({"isSnowman": False}))

    def test_normalize_winter_clamps_values(self):
        out = server.normalize_winter_result(
            {
                "isSnowman": True,
                "size": 999,
                "sun": 1,
                "shape": "길쭉함",
                "status": "녹는 중",
                "hat": "beanie",
            }
        )
        self.assertIsNotNone(out)
        self.assertEqual(out["size"], 500)
        self.assertEqual(out["sun"], 1)
        self.assertEqual(out["shape"], "길쭉함")
        self.assertEqual(out["status"], "녹는 중")
        self.assertEqual(out["rawTraits"]["hat"], "beanie")

    def test_normalize_summer_sandcastle(self):
        out = server.normalize_summer_result(
            {
                "isSandcastle": True,
                "size": 75,
                "status": "생존 중",
                "sand": "damp",
            }
        )
        self.assertEqual(out, {"size": 75, "status": "생존 중", "wet": 1})

        unknown_wet = server.normalize_summer_result(
            {
                "isSandcastle": True,
                "size": 40,
                "status": "생존 중",
                "sand": "unknown",
            }
        )
        self.assertIsNone(unknown_wet["wet"])

    def test_handle_analyze_summer_with_stub(self):
        def fake_gemini(question, images, schema, *, api_key, model):
            self.assertEqual(len(images), 1)
            self.assertEqual(api_key, "test-key")
            return {
                "isSandcastle": True,
                "size": 65,
                "status": "생존 중",
                "sand": "dry",
            }

        with patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}):
            status, body = server.handle_analyze(
                {"imageBase64": "ZmFrZQ==", "season": "summer"},
                gemini_fn=fake_gemini,
            )
        self.assertEqual(status, 200)
        self.assertTrue(body["found"])
        self.assertEqual(body["result"]["wet"], 2)

    def test_handle_verify_visit_requires_both_flags(self):
        def fake_same_only(question, images, schema, *, api_key, model):
            self.assertEqual(len(images), 2)
            return {"sameSnowman": True, "differentShot": False}

        def fake_match(question, images, schema, *, api_key, model):
            return {"sameSnowman": True, "differentShot": True}

        with patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}):
            status1, body1 = server.handle_verify_visit(
                {"originalBase64": "YQ==", "freshBase64": "Yg==", "subject": "눈사람"},
                gemini_fn=fake_same_only,
            )
            status2, body2 = server.handle_verify_visit(
                {"originalBase64": "YQ==", "freshBase64": "Yg==", "subject": "모래성"},
                gemini_fn=fake_match,
            )
        self.assertEqual(status1, 200)
        self.assertFalse(body1["match"])
        self.assertEqual(status2, 200)
        self.assertTrue(body2["match"])


if __name__ == "__main__":
    unittest.main()
