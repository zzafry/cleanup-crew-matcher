"""Checklist O3: every AI prompt lives in backend/lambda/prompts.py, and moving them there changed no wording.

FINGERPRINTS are the SHA-256 of each prompt's exact text, recorded before the move (commit 6fbebcf).
If you change a prompt on purpose, update its fingerprint here, and say so in the pull request:
a prompt change can change results, so the team lead may rerun the accuracy test. No AWS calls.
"""
import ast
import hashlib
import os
import pathlib
import sys
import unittest

os.environ.setdefault("MODEL_ID", "test-model")
os.environ.setdefault("ALLOWED_ORIGIN", "http://localhost")
os.environ.setdefault("AWS_DEFAULT_REGION", "ap-southeast-5")
LAMBDA = pathlib.Path(__file__).resolve().parents[1] / "lambda"
sys.path.insert(0, str(LAMBDA))

import app  # noqa: E402
import prompts  # noqa: E402
import sop  # noqa: E402
import v2  # noqa: E402

FINGERPRINTS = {
    "JOB_CARDS": "c6ed6909e0a30e8c633bf4a2cfe2c9caf347089b83c010cf3a2add3a13480598",
    "SAFETY": "ca5c6a4346b6592ef6214758bc2f04cdb7c29bc14e2d98309f4e822e36b11751",
    "CREW_PLAN": "a8d19f3ba84310381b5ec5b3850a2ae83881232011ccd4ee5e7353012646e9e9",
    "BRIEFINGS": "ed36a3682520a154968c3cfcb87a13dc0b4c823e79bd6a1f94a3dfcdc106e0db",
    "CHAT": "439bfae016b5123f661ffbd18b0aebd8a9948cdfb872e9f0161346878d24f871",
    "ASSESS_PROMPT": "0f8f0cae0e00444208bd4bd7bb2f8593565d673ee8462f48dae9dbaad0426669",
    "ROSTER_PROMPT": "5ceef43a3321274f95692815d0012cc1b500fd4199807e654927d88ce0642f89",
    "PLAN_PROMPT": "b314a0e7e27f09889e1bf990ca8f53e1ef9bbe9f3240267692ac031eeb3ade2e",
    "REPLAN_PROMPT": "22f8869083776b1f8bfec4881164b1ccc3a081fdc897207c7a6f781e67f06f18",
    "SOP_PROMPT": "665ed00d682aabdde7fa7711d2e7f8580b6d4d644c8703a8d3be6857d35eaef1",
    "SOP_CITE": "c5ba1b2008c37806acddd66f04e79f4c1ecc6fba92c641f11bb7ad911b977ff0",
    "SOP_CHAT_CITE": "7a3ec8aac1a62f3d3453de7d6a89380e68929ecf0810e42714247b187045a077",
    "HAZARD_TRIAGE": "39942d8efbcc36978e6fd976c576b2193a350bc7c48f51070b21c9066d013b4f",  # Mission Day hazard check (new, 17 Dec)
}


def sha(text):
    return hashlib.sha256(text.encode()).hexdigest()


class PromptsInOnePlaceTest(unittest.TestCase):
    def test_wording_unchanged(self):
        for name, fingerprint in FINGERPRINTS.items():
            with self.subTest(prompt=name):
                self.assertEqual(sha(getattr(prompts, name)), fingerprint, f"{name} text changed")

    def test_modules_use_the_prompts_file(self):
        uses = {app: ["JOB_CARDS", "SAFETY", "CREW_PLAN", "BRIEFINGS", "CHAT"],
                v2: ["ASSESS_PROMPT", "ROSTER_PROMPT", "PLAN_PROMPT", "REPLAN_PROMPT"]}
        for module, names in uses.items():
            for name in names:
                self.assertIs(getattr(module, name), getattr(prompts, name))
        self.assertIs(sop.PROMPT, prompts.SOP_PROMPT)
        self.assertIs(sop.CITE, prompts.SOP_CITE)
        self.assertIs(sop.CHAT_CITE, prompts.SOP_CHAT_CITE)

    def test_filled_in_prompts_unchanged(self):
        """Templates in prompts.py that a module fills in: check the final text the AI gets."""
        self.assertEqual(sha(v2.IMPORT_PROMPT), "9971e67435d5bd198ead5b971294389cbbe9b839bc32b0d5d00ec99a2052f5b1", "IMPORT_PROMPT text changed")
        self.assertIn("Each row has these fields: id, name, age,", v2.IMPORT_PROMPT)  # {columns} filled from v2.COLUMNS

    def test_no_prompt_text_outside_prompts_file(self):
        """A long text constant or f-string in another module is probably a prompt that belongs in prompts.py."""
        for path in sorted(LAMBDA.glob("*.py")):
            if path.name == "prompts.py":
                continue
            for node in ast.parse(path.read_text()).body:
                if not isinstance(node, ast.Assign):
                    continue
                value = node.value
                if isinstance(value, ast.JoinedStr):  # an f-string: count its fixed text (IMPORT_PROMPT was missed this way)
                    text = "".join(v.value for v in value.values if isinstance(v, ast.Constant) and isinstance(v.value, str))
                elif isinstance(value, ast.Constant) and isinstance(value.value, str):
                    text = value.value
                else:
                    continue
                if len(text) > 200:
                    self.fail(f"{path.name}:{node.lineno} has a long text constant: move it to prompts.py")


if __name__ == "__main__":
    unittest.main()
