# Permissions (checklist S5)

Every permission the app's Lambda functions have, and why. All of them are in `infra/template.yaml`.
There are no `*` actions, no AdministratorAccess and no FullAccess policies. Each permission names our own resource.

Logs: AWS SAM gives each function the standard `AWSLambdaBasicExecutionRole` (write its own CloudWatch logs only).

## CrewFunction (the API: `backend/lambda/app.py`, `v2.py`, `org.py`)

| Permission | On | Why |
|---|---|---|
| `bedrock:InvokeModel` | Claude Haiku 4.5 only (its inference profile and model) | The AI calls |
| `bedrock:ApplyGuardrail` | Our own `PiiGuardrail` and `ChatGuardrail` | Hide personal numbers; block prompt attacks in chat |
| `dynamodb:PutItem, GetItem, DeleteItem, Query, BatchWriteItem` | Our own table `AppTable` | Organisations, saved operations, background job status |
| `s3:PutObject, GetObject, DeleteObject` | Photo bucket, `org/*` only | Signed-in organisations' house photos |
| `s3:PutObject` | Photo bucket, `sop-tmp/*` only | Hand a large SOP file to the worker |
| `s3:ListBucket` | Photo bucket, only `org/*` prefixes | "Delete my organisation" removes its photos |
| `lambda:InvokeFunction` | Our own `WorkerFunction` | Start a crew plan in the background (it takes longer than the API's 29 s) |

## WorkerFunction (background crew plans and SOP reading)

| Permission | On | Why |
|---|---|---|
| `bedrock:InvokeModel` | Claude Haiku 4.5 only | The AI calls |
| `dynamodb:UpdateItem, GetItem` | Our own table `AppTable` | Write the job's progress and result |
| `s3:GetObject, DeleteObject` | Photo bucket, `sop-tmp/*` only | Read the SOP file, then delete it |
| `execute-api:Invoke` | The CendekiAwan AI gateway only | Optional Sonnet 5.5 crew plans (`PLAN_MODEL`, off by default) |

## PreSignUpFunction (Cognito sign-up check)

Logs only. No other permissions.

## Why more than "model, guardrail and logs"

The checklist's minimum is the model, the guardrail and logs. The app also saves organisations' data and photos and runs
long crew plans in the background, so it needs the table, the bucket and the worker. Each of those is limited to our own
resource, and the S3 rights are limited to the folder each feature uses.
