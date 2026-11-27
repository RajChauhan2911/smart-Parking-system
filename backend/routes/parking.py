from flask import Blueprint, jsonify
from models.parking import Parking, ParkingSlot


parking_bp = Blueprint(
    "parking",
    __name__,
    url_prefix="/api/parking"
)


@parking_bp.route("", methods=["GET"])
def get_parking_locations():

    locations = Parking.query.all()

    result = []

    for parking in locations:

        slots = ParkingSlot.query.filter_by(
            parking_id=parking.id
        ).all()

        result.append({
            "id": parking.id,
            "name": parking.name,
            "area": parking.area,
            "address": parking.address,
            "price_per_hour": parking.price_per_hour,
            "total_slots": parking.total_slots,
            "available_slots": parking.available_slots,

            "slots": [
                {
                    "id": slot.id,
                    "slot_number": slot.slot_number,
                    "status": slot.status,
                    "vehicle_type": slot.vehicle_type
                }
                for slot in slots
            ]
        })

    return jsonify({
        "success": True,
        "parking": result
    })


@parking_bp.route("/<int:parking_id>", methods=["GET"])
def get_parking(parking_id):

    parking = Parking.query.get(parking_id)

    if not parking:
        return jsonify({
            "success": False,
            "message": "Parking location not found"
        }), 404

    slots = ParkingSlot.query.filter_by(
        parking_id=parking.id
    ).all()

    return jsonify({
        "success": True,
        "parking": {
            "id": parking.id,
            "name": parking.name,
            "area": parking.area,
            "address": parking.address,
            "price_per_hour": parking.price_per_hour,
            "total_slots": parking.total_slots,
            "available_slots": parking.available_slots,

            "slots": [
                {
                    "id": slot.id,
                    "slot_number": slot.slot_number,
                    "status": slot.status,
                    "vehicle_type": slot.vehicle_type
                }
                for slot in slots
            ]
        }
    })