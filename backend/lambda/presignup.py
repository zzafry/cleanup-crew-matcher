"""Cognito pre sign-up trigger: confirm new accounts at once, with no emailed code (docs/v2/PLAN.md M4).

The email is marked verified so "forgot password" still works (its reset code goes to that inbox, which proves
ownership then). Joining an organisation does not trust the email: it needs the invite code from the admin.
"""


def handler(event, context):
    event["response"].update(autoConfirmUser=True, autoVerifyEmail=True)
    return event
