import os
import firebase_admin

from firebase_admin import auth as firebase_auth
from firebase_admin import credentials


def initialize_firebase():
    if firebase_admin._apps:
        return

    credentials_path = os.getenv(
        "FIREBASE_CREDENTIALS",
        "fb service account.json"
    )

    cred = credentials.Certificate(credentials_path)

    firebase_admin.initialize_app(cred)


def verify_firebase_token(id_token):
    try:
        decoded_token = firebase_auth.verify_id_token(id_token)
        return decoded_token
    except Exception as e:
        print("Firebase token verification error:", e)
        return None