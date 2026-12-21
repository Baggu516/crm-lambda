# crm-lambda

AWS Lambda workers for Hisab reminders and loan confirmation email.

- `handler.js` checks due installments from the reminder queue.
- `emailHandler.js` sends confirmation and reminder mail from the email queue.

## Setup

```bash
npm install
copy .env.example .env
npm test
```

Set `MONGODB_URI`, `EMI_REMINDER_SES_FROM_EMAIL`, and `EMI_REMINDER_SNS_TOPIC_ARN` in `.env` before deploying.
