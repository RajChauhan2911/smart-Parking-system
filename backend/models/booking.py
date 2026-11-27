from datetime import datetime
from extensions import db


class Booking(db.Model):
    __tablename__ = "bookings"

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    parking_id = db.Column(
        db.Integer,
        db.ForeignKey("parking_locations.id"),
        nullable=False
    )

    slot_number = db.Column(db.String(20), nullable=False)
    booking_date = db.Column(db.Date, nullable=False)
    start_time = db.Column(db.Time, nullable=False)
    duration_hours = db.Column(db.Integer, nullable=False)
    amount = db.Column(db.Float, nullable=False)

    vehicle_type = db.Column(
        db.String(30),
        default="Car"
    )

    status = db.Column(
        db.String(30),
        default="Upcoming"
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )