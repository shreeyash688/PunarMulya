import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.database.connection import SessionLocal
from app.models.recycler import Recycler


# All locations are approximate city-centre coordinates.
# These are fictional demo recyclers, not real businesses.

CITY_DATA = {
    "Mumbai": {
        "state": "Maharashtra",
        "latitude": 19.0760,
        "longitude": 72.8777,
        "count": 12,
    },
    "Pune": {
        "state": "Maharashtra",
        "latitude": 18.5204,
        "longitude": 73.8567,
        "count": 10,
    },
    "Delhi": {
        "state": "Delhi",
        "latitude": 28.6139,
        "longitude": 77.2090,
        "count": 10,
    },
    "Bengaluru": {
        "state": "Karnataka",
        "latitude": 12.9716,
        "longitude": 77.5946,
        "count": 8,
    },
    "Hyderabad": {
        "state": "Telangana",
        "latitude": 17.3850,
        "longitude": 78.4867,
        "count": 7,
    },
    "Chennai": {
        "state": "Tamil Nadu",
        "latitude": 13.0827,
        "longitude": 80.2707,
        "count": 6,
    },
    "Kolkata": {
        "state": "West Bengal",
        "latitude": 22.5726,
        "longitude": 88.3639,
        "count": 6,
    },
    "Ahmedabad": {
        "state": "Gujarat",
        "latitude": 23.0225,
        "longitude": 72.5714,
        "count": 5,
    },
    "Nagpur": {
        "state": "Maharashtra",
        "latitude": 21.1458,
        "longitude": 79.0882,
        "count": 4,
    },
    "Nashik": {
        "state": "Maharashtra",
        "latitude": 19.9975,
        "longitude": 73.7898,
        "count": 3,
    },
    "Jaipur": {
        "state": "Rajasthan",
        "latitude": 26.9124,
        "longitude": 75.7873,
        "count": 4,
    },
}


def seed_demo_recyclers():
    db = SessionLocal()

    try:
        existing_emails = {
            email
            for (email,) in db.query(Recycler.email).filter(
                Recycler.email.isnot(None)
            ).all()
        }

        added = 0
        skipped = 0

        for city, details in CITY_DATA.items():

            for number in range(1, details["count"] + 1):

                email = (
                    f"demo.recycler."
                    f"{city.lower()}."
                    f"{number:02d}@example.com"
                )

                if email in existing_emails:
                    skipped += 1
                    continue

                # Small deterministic coordinate offsets
                # to spread demo markers around each city.
                latitude = details["latitude"] + (
                    (number % 5) - 2
                ) * 0.012

                longitude = details["longitude"] + (
                    (number % 4) - 1.5
                ) * 0.012

                recycler = Recycler(
                    name=f"Demo E-Waste Recycler {city} {number:02d}",
                    address=f"Demo Industrial Area, {city}",
                    city=city,
                    state=details["state"],
                    pincode=None,
                    contact_number=None,
                    email=email,
                    latitude=latitude,
                    longitude=longitude,
                    is_verified=True,
                )

                db.add(recycler)
                existing_emails.add(email)
                added += 1

        db.commit()

        print("\nDemo recycler seeding completed!")
        print(f"New recyclers added: {added}")
        print(f"Existing records skipped: {skipped}")
        print(f"Total demo records requested: 75")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    seed_demo_recyclers()