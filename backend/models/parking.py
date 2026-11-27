from extensions import db


class Parking(db.Model):
    __tablename__ = "parking_locations"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    area = db.Column(db.String(100), nullable=False)
    address = db.Column(db.String(255), nullable=False)
    price_per_hour = db.Column(db.Float, nullable=False)
    total_slots = db.Column(db.Integer, nullable=False)
    available_slots = db.Column(db.Integer, nullable=False)


class ParkingSlot(db.Model):
    __tablename__ = "parking_slots"

    id = db.Column(db.Integer, primary_key=True)
    parking_id = db.Column(
        db.Integer,
        db.ForeignKey("parking_locations.id"),
        nullable=False
    )
    slot_number = db.Column(db.String(20), nullable=False)
    status = db.Column(db.String(20), default="available")
    vehicle_type = db.Column(db.String(30), nullable=True)