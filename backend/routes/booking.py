from datetime import datetime

from flask import Blueprint, jsonify, request

from extensions import db

from models.booking import Booking
from models.parking import Parking, ParkingSlot
from routes.auth import get_authenticated_user


booking_bp = Blueprint(
    "booking",
    __name__,
    url_prefix="/api/bookings"
)


# CREATE BOOKING
@booking_bp.route("", methods=["POST"])
def create_booking():

    user = get_authenticated_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "Authentication required"
        }), 401

    user_id = user.id
    data = request.get_json() or {}

    parking_id = data.get("parking_id")
    slot_number = data.get("slot_number")
    booking_date = data.get("booking_date")
    start_time = data.get("start_time")
    duration_hours = data.get("duration_hours")
    vehicle_type = data.get("vehicle_type", "Car")

    if not all([
        parking_id,
        slot_number,
        booking_date,
        start_time,
        duration_hours
    ]):
        return jsonify({
            "success": False,
            "message": "All booking fields are required"
        }), 400

    parking = Parking.query.get(parking_id)

    if not parking:
        return jsonify({
            "success": False,
            "message": "Parking location not found"
        }), 404

    slot = ParkingSlot.query.filter_by(
        parking_id=parking_id,
        slot_number=slot_number
    ).first()

    if not slot:
        return jsonify({
            "success": False,
            "message": "Parking slot not found"
        }), 404

    if slot.status == "occupied":
        return jsonify({
            "success": False,
            "message": "Parking slot is currently occupied"
        }), 409

    try:
        parsed_date = datetime.strptime(
            booking_date,
            "%Y-%m-%d"
        ).date()

        parsed_time = datetime.strptime(
            start_time,
            "%H:%M"
        ).time()

        duration_hours = int(duration_hours)

    except (ValueError, TypeError):

        return jsonify({
            "success": False,
            "message": "Invalid date, time or duration"
        }), 400

    amount = parking.price_per_hour * duration_hours

    booking = Booking(
        user_id=user_id,
        parking_id=parking_id,
        slot_number=slot_number,
        booking_date=parsed_date,
        start_time=parsed_time,
        duration_hours=duration_hours,
        amount=amount,
        vehicle_type=vehicle_type,
        status="Upcoming"
    )

    db.session.add(booking)

    # Mark slot as occupied/reserved
    slot.status = "occupied"

    if parking.available_slots > 0:
        parking.available_slots -= 1

    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Parking booked successfully",
        "booking": {
            "id": booking.id,
            "parking_id": parking_id,
            "slot_number": slot_number,
            "booking_date": str(parsed_date),
            "start_time": str(parsed_time),
            "duration_hours": duration_hours,
            "amount": amount,
            "vehicle_type": vehicle_type,
            "status": booking.status
        }
    }), 201


# GET MY BOOKINGS
@booking_bp.route("", methods=["GET"])
def get_my_bookings():

    user = get_authenticated_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "Authentication required"
        }), 401

    user_id = user.id

    bookings = Booking.query.filter_by(
        user_id=user_id
    ).order_by(
        Booking.created_at.desc()
    ).all()

    result = []

    for booking in bookings:

        parking = Parking.query.get(
            booking.parking_id
        )

        result.append({
            "id": booking.id,
            "parking_id": booking.parking_id,
            "parking_name": parking.name if parking else "Unknown",
            "area": parking.area if parking else "",
            "slot_number": booking.slot_number,
            "booking_date": str(booking.booking_date),
            "start_time": str(booking.start_time),
            "duration_hours": booking.duration_hours,
            "amount": booking.amount,
            "vehicle_type": booking.vehicle_type,
            "status": booking.status
        })

    return jsonify({
        "success": True,
        "bookings": result
    })


# CANCEL BOOKING
@booking_bp.route("/<int:booking_id>", methods=["DELETE"])
def cancel_booking(booking_id):

    user = get_authenticated_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "Authentication required"
        }), 401

    user_id = user.id

    booking = Booking.query.filter_by(
        id=booking_id,
        user_id=user_id
    ).first()

    if not booking:

        return jsonify({
            "success": False,
            "message": "Booking not found"
        }), 404

    if booking.status == "Cancelled":

        return jsonify({
            "success": False,
            "message": "Booking already cancelled"
        }), 400

    # Free the parking slot
    slot = ParkingSlot.query.filter_by(
        parking_id=booking.parking_id,
        slot_number=booking.slot_number
    ).first()

    if slot:
        slot.status = "available"

    parking = Parking.query.get(
        booking.parking_id
    )

    if parking:
        parking.available_slots += 1

    booking.status = "Cancelled"

    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Booking cancelled successfully"
    })