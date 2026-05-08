from flask import Flask, request, jsonify
from flask_cors import CORS
import pickle
import re
import sqlite3
import validators
from datetime import datetime

app = Flask(__name__)

CORS(app)

# Load model
model = pickle.load(open("model.pkl", "rb"))

# Load vectorizer
vectorizer = pickle.load(open("vectorizer.pkl", "rb"))

# Database connection
conn = sqlite3.connect(
    'database/emails.db',
    check_same_thread=False
)

cursor = conn.cursor()

# Create table
cursor.execute('''
CREATE TABLE IF NOT EXISTS email_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT,
    prediction INTEGER,
    confidence REAL,
    risk_score INTEGER,
    timestamp TEXT
)
''')

conn.commit()

# Risk score function

def calculate_risk_score(email):

    score = 0

    suspicious_words = [

    "urgent",
    "verify",
    "bank",
    "password",
    "otp",
    "click",
    "winner",
    "free",
    "money",
    "reward",
    "bitcoin",
    "account suspended",
    "login",
    "verify account",
    "security alert",
    "limited time",
    "claim now",
    "bank details",
    "update account",
    "confirm identity",
    "gift card",
    "crypto",
    "suspicious activity",
    "immediately",
    "account closure"
]

    email_lower = email.lower()

    for word in suspicious_words:

        if word in email_lower:
            score += 10

    urls = re.findall(r'https?://\\S+', email)

    for url in urls:

        if validators.url(url):
            score += 20

    return min(score, 100)

# AI explanation

def generate_explanation(email, prediction):

    reasons = []

    email_lower = email.lower()

    if "urgent" in email_lower:
        reasons.append("Contains urgency language")

    if "password" in email_lower:
        reasons.append("Requests password information")

    if "verify" in email_lower:
        reasons.append("Requests verification")

    if "money" in email_lower:
        reasons.append("Mentions money or rewards")

    if re.findall(r'https?://\\S+', email):
        reasons.append("Contains suspicious links")

    if prediction == 0:
        reasons.append("Email appears safe")

    return reasons

# Home route
@app.route('/')
def home():
    return "Advanced Email Fraud Detection API Running"

# Prediction route
@app.route('/predict', methods=['POST'])
def predict():

    try:

        data = request.get_json()

        email = data['email']

        transformed_email = vectorizer.transform([email])

        prediction = model.predict(transformed_email)[0]

        probability = model.predict_proba(
            transformed_email
        )[0][1]

        risk_score = calculate_risk_score(email)

        explanation = generate_explanation(
            email,
            prediction
        )

        timestamp = datetime.now().strftime(
            "%Y-%m-%d %H:%M:%S"
        )

        # Save to database
        cursor.execute('''
        INSERT INTO email_logs
        (email, prediction, confidence, risk_score, timestamp)
        VALUES (?, ?, ?, ?, ?)
        ''', (
            email,
            int(prediction),
            float(probability),
            risk_score,
            timestamp
        ))

        conn.commit()

        result = {
            "prediction": int(prediction),
            "confidence": float(probability),
            "risk_score": risk_score,
            "explanation": explanation,
            "timestamp": timestamp
        }

        return jsonify(result)

    except Exception as e:

        return jsonify({
            "error": str(e)
        })

# History route
@app.route('/history')
def history():

    cursor.execute('''
    SELECT email, prediction, risk_score, timestamp
    FROM email_logs
    ORDER BY id DESC
    LIMIT 5
    ''')

    rows = cursor.fetchall()

    history_data = []

    for row in rows:

        history_data.append({
            "email": row[0],
            "prediction": row[1],
            "risk_score": row[2],
            "timestamp": row[3]
        })

    return jsonify(history_data)

# Analytics route
@app.route('/analytics')
def analytics():

    cursor.execute(
        "SELECT COUNT(*) FROM email_logs"
    )

    total = cursor.fetchone()[0]

    cursor.execute(
        "SELECT COUNT(*) FROM email_logs WHERE prediction=1"
    )

    fraud = cursor.fetchone()[0]

    cursor.execute(
        "SELECT COUNT(*) FROM email_logs WHERE prediction=0"
    )

    safe = cursor.fetchone()[0]

    return jsonify({
        "total_emails": total,
        "fraud_detected": fraud,
        "safe_emails": safe
    })

if __name__ == "__main__":
    app.run(debug=True)
