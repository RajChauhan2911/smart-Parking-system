import os

import firebase_admin
from firebase_admin import auth as firebase_auth
from firebase_admin import credentials


def initialize_firebase():
    """
    Initialize Firebase Admin SDK once.
    """

    # Firebase is already initialized
    if firebase_admin._apps:
        return firebase_admin.get_app()

    credentials_path = os.getenv(
        "FIREBASE_CREDENTIALS",
        "fb service account.json"
    )

    # Convert relative path to path relative to backend folder
    if not os.path.isabs(credentials_path):
        credentials_path = os.path.join(
            os.path.dirname(os.path.abspath(__file__)),
            credentials_path
        )

    if not os.path.exists(credentials_path):
        raise FileNotFoundError(
            f"Firebase service account file not found: {credentials_path}"
        )

    cred = credentials.Certificate(credentials_path)

    return firebase_admin.initialize_app(cred)


def verify_firebase_token(id_token):
    """
    Verify a Firebase ID token and return decoded user information.
    """

    try:
        if not firebase_admin._apps:
            initialize_firebase()

        decoded_token = firebase_auth.verify_id_token(id_token)

        return decoded_token

    except Exception as e:
        print(f"Firebase token verification failed: {e}")
        return None