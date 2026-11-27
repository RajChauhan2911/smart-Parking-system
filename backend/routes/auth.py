import sys
from pathlib import Path
from datetime import date

sys.path.insert(
    0,
    str(Path(__file__).resolve().parent.parent)
)

from flask import Blueprint, request, jsonify

from extensions import db
from models.user import User, UserProfile
from fb_auth import verify_firebase_token


auth_bp = Blueprint(
    "auth",
    __name__,
    url_prefix="/api/auth"
)


# --------------------------------------------------
# Helper: get Firebase user from Authorization header
# --------------------------------------------------

def get_authenticated_user():

    auth_header = request.headers.get(
        "Authorization",
        ""
    )

    if not auth_header.startswith("Bearer "):
        return None

    id_token = auth_header.split(
        " ",
        1
    )[1]

    decoded_token = verify_firebase_token(id_token)

    if not decoded_token:
        return None

    firebase_uid = decoded_token.get("uid")

    if not firebase_uid:
        return None

    user = User.query.filter_by(
        firebase_uid=firebase_uid
    ).first()

    return user


# --------------------------------------------------
# Sync Firebase user with MySQL
# --------------------------------------------------

@auth_bp.route("/sync", methods=["POST"])
def sync_user():

    auth_header = request.headers.get(
        "Authorization",
        ""
    )

    if not auth_header.startswith("Bearer "):
        return jsonify({
            "success": False,
            "message": "Firebase authentication token is missing"
        }), 401

    id_token = auth_header.split(
        " ",
        1
    )[1]

    decoded_token = verify_firebase_token(id_token)

    if not decoded_token:
        return jsonify({
            "success": False,
            "message": "Invalid Firebase authentication token"
        }), 401

    firebase_uid = decoded_token.get("uid")

    firebase_phone = decoded_token.get(
        "phone_number"
    )

    firebase_email = decoded_token.get(
        "email"
    )

    if not firebase_email and firebase_phone:
        firebase_email = (
            f"{firebase_uid}@phone.local"
        )

    if not firebase_email:
        firebase_email = (
            f"{firebase_uid}@user.local"
        )

    data = request.get_json(
        silent=True
    ) or {}

    name = (
        data.get("name")
        or decoded_token.get("name")
        or firebase_email.split("@")[0]
        or "User"
    )

    # First search using Firebase UID
    user = User.query.filter_by(
        firebase_uid=firebase_uid
    ).first()

    # If not found, search using email
    if not user:
        user = User.query.filter_by(
            email=firebase_email
        ).first()

    if user:

        user.firebase_uid = firebase_uid
        user.email = firebase_email

        if firebase_phone:
            user.phone = firebase_phone

    else:

        user = User(
            firebase_uid=firebase_uid,
            name=name,
            email=firebase_email,
            phone=firebase_phone
        )

        db.session.add(user)

    try:

        db.session.commit()

    except Exception as e:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Failed to synchronize user",
            "error": str(e)
        }), 500

    return jsonify({
        "success": True,
        "message": "User synchronized successfully",
        "user": user.to_dict()
    }), 200


# --------------------------------------------------
# Get current user
# --------------------------------------------------

@auth_bp.route("/me", methods=["GET"])
def get_current_user():

    user = get_authenticated_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found or authentication failed"
        }), 401

    return jsonify({
        "success": True,
        "user": user.to_dict()
    }), 200


# --------------------------------------------------
# Update profile
# --------------------------------------------------

@auth_bp.route("/profile", methods=["PUT"])
def update_profile():

    user = get_authenticated_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "Authentication required"
        }), 401

    data = request.get_json(
        silent=True
    ) or {}

    # Login identifiers are intentionally not editable in profile settings.
    if "name" in data:
        name = str(
            data["name"]
        ).strip()

        if not name:
            return jsonify({
                "success": False,
                "message": "Name cannot be empty"
            }), 400

        user.name = name

    if "profile_image" in data:
        profile_image = data["profile_image"]
        if profile_image is not None:
            profile_image = str(profile_image).strip()
            if len(profile_image) > 500:
                return jsonify({
                    "success": False,
                    "message": "Profile image URL is too long"
                }), 400
        user.profile_image = profile_image

    profile_fields = ("birthdate", "state", "district", "city")
    if any(field in data for field in profile_fields):
        details = user.profile_details
        if not details:
            details = UserProfile(user=user)
            db.session.add(details)

        if "birthdate" in data:
            value = data["birthdate"]
            if value:
                try:
                    birthdate = date.fromisoformat(str(value))
                except ValueError:
                    return jsonify({
                        "success": False,
                        "message": "Birthdate must be a valid ISO date"
                    }), 400

                if birthdate >= date.today():
                    return jsonify({
                        "success": False,
                        "message": "Birthdate must be in the past"
                    }), 400
                details.birthdate = birthdate
            else:
                details.birthdate = None

        for field in ("state", "district", "city"):
            if field in data:
                value = str(data[field] or "").strip()
                if len(value) > 100:
                    return jsonify({
                        "success": False,
                        "message": f"{field.title()} must be 100 characters or fewer"
                    }), 400
                setattr(details, field, value)

    try:

        db.session.commit()

    except Exception as e:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Failed to update profile",
            "error": str(e)
        }), 500

    return jsonify({
        "success": True,
        "message": "Profile updated successfully",
        "user": user.to_dict()
    }), 200