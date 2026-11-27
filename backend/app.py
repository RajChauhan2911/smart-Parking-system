from flask import Flask, jsonify
from flask_cors import CORS

from config import Config
from extensions import db
from importlib import import_module


_fb_auth_module = import_module(
    f"{__package__}.fb_auth" if __package__ else "fb_auth"
)
initialize_firebase = _fb_auth_module.initialize_firebase

from models.user import User
from routes.auth import auth_bp
from routes.parking import parking_bp
from routes.booking import booking_bp


def create_app():

    app = Flask(__name__)

    app.config.from_object(Config)

    CORS(
        app,
        origins=[
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:5174",
            "http://127.0.0.1:5174"
        ],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
        supports_credentials=True
    )

    db.init_app(app)

    initialize_firebase()

    app.register_blueprint(auth_bp)
    app.register_blueprint(parking_bp)
    app.register_blueprint(booking_bp)

    with app.app_context():
        db.create_all()

    @app.route("/")
    def home():
        return jsonify({
            "success": True,
            "message": "Smart Parking API is running"
        })

    @app.route("/api/health")
    def health():
        return jsonify({
            "success": True,
            "message": "Backend and database are working"
        })

    return app


app = create_app()


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )