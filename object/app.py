import json
import os
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
STORE_PATH = os.path.join(DATA_DIR, "store.json")

DEFAULT_HOSPITALS = [
    {
        "id": "HOSP-01",
        "name": "K.R. Hospital Blood Bank",
        "locality": "Nazarbad",
        "lat": 12.3052,
        "lon": 76.6558,
        "phone": "+91 821 242 2085",
        "verified": True,
        "stock": {"A+": 18, "A-": 5, "B+": 22, "B-": 4, "AB+": 9, "AB-": 2, "O+": 26, "O-": 6},
    },
    {
        "id": "HOSP-02",
        "name": "JSS Hospital Blood Centre",
        "locality": "Bannimantap",
        "lat": 12.3264,
        "lon": 76.6489,
        "phone": "+91 821 233 5555",
        "verified": True,
        "stock": {"A+": 24, "A-": 6, "B+": 19, "B-": 5, "AB+": 11, "AB-": 3, "O+": 30, "O-": 7},
    },
    {
        "id": "HOSP-03",
        "name": "Apollo BGS Hospitals Blood Bank",
        "locality": "Kuvempunagar",
        "lat": 12.2886,
        "lon": 76.6317,
        "phone": "+91 821 256 8888",
        "verified": True,
        "stock": {"A+": 15, "A-": 4, "B+": 17, "B-": 3, "AB+": 8, "AB-": 2, "O+": 21, "O-": 5},
    },
    {
        "id": "HOSP-04",
        "name": "Manipal Hospital Mysore Blood Bank",
        "locality": "Hebbal",
        "lat": 12.3564,
        "lon": 76.6132,
        "phone": "+91 821 255 7777",
        "verified": True,
        "stock": {"A+": 14, "A-": 3, "B+": 16, "B-": 4, "AB+": 7, "AB-": 2, "O+": 19, "O-": 4},
    },
    {
        "id": "HOSP-05",
        "name": "Cheluvamba Hospital Blood Unit",
        "locality": "Jayalakshmipuram",
        "lat": 12.3135,
        "lon": 76.6352,
        "phone": "+91 821 242 0354",
        "verified": True,
        "stock": {"A+": 12, "A-": 3, "B+": 14, "B-": 2, "AB+": 6, "AB-": 1, "O+": 18, "O-": 4},
    },
    {
        "id": "HOSP-06",
        "name": "Saraswathipuram Care Blood Bank",
        "locality": "Saraswathipuram",
        "lat": 12.3071,
        "lon": 76.6258,
        "phone": "+91 821 254 1122",
        "verified": True,
        "stock": {"A+": 10, "A-": 2, "B+": 12, "B-": 2, "AB+": 5, "AB-": 1, "O+": 15, "O-": 3},
    },
    {
        "id": "HOSP-07",
        "name": "Columbia Asia Referral Blood Bank",
        "locality": "Gokulam",
        "lat": 12.3298,
        "lon": 76.6285,
        "phone": "+91 821 251 8888",
        "verified": True,
        "stock": {"A+": 16, "A-": 4, "B+": 15, "B-": 3, "AB+": 7, "AB-": 2, "O+": 20, "O-": 4},
    },
    {
        "id": "HOSP-08",
        "name": "Cauvery Heart & Multispeciality Centre",
        "locality": "Vijayanagar",
        "lat": 12.3372,
        "lon": 76.6124,
        "phone": "+91 821 241 6666",
        "verified": True,
        "stock": {"A+": 13, "A-": 3, "B+": 14, "B-": 3, "AB+": 6, "AB-": 1, "O+": 17, "O-": 3},
    },
    {
        "id": "HOSP-09",
        "name": "Kamakshi Hospital Blood Storage",
        "locality": "Saraswathipuram",
        "lat": 12.3045,
        "lon": 76.6291,
        "phone": "+91 821 424 1000",
        "verified": True,
        "stock": {"A+": 11, "A-": 2, "B+": 13, "B-": 2, "AB+": 5, "AB-": 1, "O+": 16, "O-": 3},
    },
    {
        "id": "HOSP-10",
        "name": "Mysore Specialty Blood Bank",
        "locality": "Vontikoppal",
        "lat": 12.3219,
        "lon": 76.6378,
        "phone": "+91 821 241 2900",
        "verified": True,
        "stock": {"A+": 9, "A-": 2, "B+": 11, "B-": 2, "AB+": 4, "AB-": 1, "O+": 14, "O-": 2},
    },
    {
        "id": "HOSP-11",
        "name": "Gokulam Lifeline Blood Centre",
        "locality": "Gokulam",
        "lat": 12.3341,
        "lon": 76.6229,
        "phone": "+91 821 251 4400",
        "verified": True,
        "stock": {"A+": 12, "A-": 3, "B+": 10, "B-": 2, "AB+": 6, "AB-": 1, "O+": 15, "O-": 3},
    },
    {
        "id": "HOSP-12",
        "name": "Kuvempunagar Trauma & Blood Unit",
        "locality": "Kuvempunagar",
        "lat": 12.2832,
        "lon": 76.6281,
        "phone": "+91 821 246 7711",
        "verified": True,
        "stock": {"A+": 14, "A-": 3, "B+": 15, "B-": 3, "AB+": 7, "AB-": 2, "O+": 18, "O-": 4},
    },
    {
        "id": "HOSP-13",
        "name": "JP Nagar Community Blood Bank",
        "locality": "JP Nagar",
        "lat": 12.2738,
        "lon": 76.6435,
        "phone": "+91 821 248 9012",
        "verified": True,
        "stock": {"A+": 8, "A-": 2, "B+": 9, "B-": 2, "AB+": 4, "AB-": 1, "O+": 12, "O-": 2},
    },
    {
        "id": "HOSP-14",
        "name": "Bogadi Valley Health & Blood Bank",
        "locality": "Bogadi",
        "lat": 12.3167,
        "lon": 76.6012,
        "phone": "+91 821 254 8833",
        "verified": True,
        "stock": {"A+": 10, "A-": 2, "B+": 12, "B-": 2, "AB+": 5, "AB-": 1, "O+": 14, "O-": 3},
    },
    {
        "id": "HOSP-15",
        "name": "Alanahalli Red Cross Blood Centre",
        "locality": "Alanahalli",
        "lat": 12.3194,
        "lon": 76.6789,
        "phone": "+91 821 247 5522",
        "verified": True,
        "stock": {"A+": 17, "A-": 4, "B+": 18, "B-": 4, "AB+": 8, "AB-": 2, "O+": 23, "O-": 5},
    },
    {
        "id": "HOSP-16",
        "name": "VV Mohalla Medical & Blood Bank",
        "locality": "VV Mohalla",
        "lat": 12.3189,
        "lon": 76.6311,
        "phone": "+91 821 251 9900",
        "verified": True,
        "stock": {"A+": 11, "A-": 3, "B+": 13, "B-": 2, "AB+": 6, "AB-": 1, "O+": 16, "O-": 3},
    },
    {
        "id": "HOSP-17",
        "name": "Nazarbad Civic Hospital Blood Bank",
        "locality": "Nazarbad",
        "lat": 12.3018,
        "lon": 76.6604,
        "phone": "+91 821 242 6610",
        "verified": True,
        "stock": {"A+": 9, "A-": 2, "B+": 10, "B-": 2, "AB+": 4, "AB-": 1, "O+": 13, "O-": 2},
    },
    {
        "id": "HOSP-18",
        "name": "Vijayanagar 2nd Stage Blood Bank",
        "locality": "Vijayanagar",
        "lat": 12.3425,
        "lon": 76.6054,
        "phone": "+91 821 241 3344",
        "verified": True,
        "stock": {"A+": 15, "A-": 3, "B+": 16, "B-": 3, "AB+": 7, "AB-": 2, "O+": 20, "O-": 4},
    },
    {
        "id": "HOSP-19",
        "name": "Bannimantap Care & Blood Storage",
        "locality": "Bannimantap",
        "lat": 12.3312,
        "lon": 76.6521,
        "phone": "+91 821 249 1188",
        "verified": True,
        "stock": {"A+": 12, "A-": 2, "B+": 11, "B-": 2, "AB+": 5, "AB-": 1, "O+": 15, "O-": 3},
    },
    {
        "id": "HOSP-20",
        "name": "Hebbal Industrial Health Blood Bank",
        "locality": "Hebbal",
        "lat": 12.3618,
        "lon": 76.6195,
        "phone": "+91 821 255 4499",
        "verified": True,
        "stock": {"A+": 13, "A-": 3, "B+": 14, "B-": 3, "AB+": 6, "AB-": 1, "O+": 17, "O-": 4},
    },
]

DEFAULT_DONORS = [
    {"name": "Ananya Rao", "email": "ananya.rao@example.com", "phone": "+91 98860 11201", "locality": "Gokulam", "bloodGroup": "O+", "lastDonated": "2025-07-15", "password": "donor123", "role": "donor"},
    {"name": "Karthik Gowda", "email": "karthik.gowda@example.com", "phone": "+91 98451 11202", "locality": "Kuvempunagar", "bloodGroup": "A+", "lastDonated": "2026-10-10", "password": "donor123", "role": "donor"},
    {"name": "Sneha Hegde", "email": "sneha.hegde@example.com", "phone": "+91 99001 11203", "locality": "Vijayanagar", "bloodGroup": "B+", "lastDonated": "2025-09-20", "password": "donor123", "role": "donor"},
    {"name": "Vikram Bhat", "email": "vikram.bhat@example.com", "phone": "+91 97402 11204", "locality": "Saraswathipuram", "bloodGroup": "AB+", "lastDonated": "2025-11-05", "password": "donor123", "role": "donor"},
    {"name": "Pooja Shetty", "email": "pooja.shetty@example.com", "phone": "+91 96112 11205", "locality": "Jayalakshmipuram", "bloodGroup": "O-", "lastDonated": "2025-08-12", "password": "donor123", "role": "donor"},
    {"name": "Rohan Kulkarni", "email": "rohan.kulkarni@example.com", "phone": "+91 95350 11206", "locality": "Hebbal", "bloodGroup": "A-", "lastDonated": "2026-11-01", "password": "donor123", "role": "donor"},
    {"name": "Divya Nair", "email": "divya.nair@example.com", "phone": "+91 94480 11207", "locality": "JP Nagar", "bloodGroup": "B-", "lastDonated": "2025-06-18", "password": "donor123", "role": "donor"},
    {"name": "Harsha Vardhan", "email": "harsha.vardhan@example.com", "phone": "+91 98802 11208", "locality": "Nazarbad", "bloodGroup": "AB-", "lastDonated": "2025-10-22", "password": "donor123", "role": "donor"},
    {"name": "Meghana Urs", "email": "meghana.urs@example.com", "phone": "+91 99861 11209", "locality": "Vontikoppal", "bloodGroup": "O+", "lastDonated": "2025-12-01", "password": "donor123", "role": "donor"},
    {"name": "Nithin Raj", "email": "nithin.raj@example.com", "phone": "+91 97319 11210", "locality": "Bogadi", "bloodGroup": "A+", "lastDonated": "2026-09-28", "password": "donor123", "role": "donor"},
    {"name": "Kavya Deshpande", "email": "kavya.deshpande@example.com", "phone": "+91 96321 11211", "locality": "Bannimantap", "bloodGroup": "B+", "lastDonated": "2025-07-30", "password": "donor123", "role": "donor"},
    {"name": "Deepak Shenoy", "email": "deepak.shenoy@example.com", "phone": "+91 95910 11212", "locality": "Alanahalli", "bloodGroup": "AB+", "lastDonated": "2025-08-25", "password": "donor123", "role": "donor"},
    {"name": "Shruti Kamath", "email": "shruti.kamath@example.com", "phone": "+91 94801 11213", "locality": "VV Mohalla", "bloodGroup": "O+", "lastDonated": "2026-10-18", "password": "donor123", "role": "donor"},
    {"name": "Pranav Jois", "email": "pranav.jois@example.com", "phone": "+91 98440 11214", "locality": "Gokulam", "bloodGroup": "A+", "lastDonated": "2025-06-05", "password": "donor123", "role": "donor"},
    {"name": "Rashmi Patil", "email": "rashmi.patil@example.com", "phone": "+91 99162 11215", "locality": "Kuvempunagar", "bloodGroup": "B+", "lastDonated": "2025-11-19", "password": "donor123", "role": "donor"},
    {"name": "Sandeep Hebbar", "email": "sandeep.hebbar@example.com", "phone": "+91 97415 11216", "locality": "Vijayanagar", "bloodGroup": "O-", "lastDonated": "2025-09-03", "password": "donor123", "role": "donor"},
    {"name": "Keerthi Acharya", "email": "keerthi.acharya@example.com", "phone": "+91 96865 11217", "locality": "Saraswathipuram", "bloodGroup": "A-", "lastDonated": "2025-07-11", "password": "donor123", "role": "donor"},
    {"name": "Manoj Kumar", "email": "manoj.kumar@example.com", "phone": "+91 95382 11218", "locality": "Jayalakshmipuram", "bloodGroup": "O+", "lastDonated": "2026-11-12", "password": "donor123", "role": "donor"},
    {"name": "Spoorthi Gowda", "email": "spoorthi.gowda@example.com", "phone": "+91 94490 11219", "locality": "Hebbal", "bloodGroup": "B+", "lastDonated": "2025-08-08", "password": "donor123", "role": "donor"},
    {"name": "Tarun S.", "email": "tarun.s@example.com", "phone": "+91 98807 11220", "locality": "Nazarbad", "bloodGroup": "AB+", "lastDonated": "2025-10-02", "password": "donor123", "role": "donor"},
]

DEFAULT_STORE = {
    "patients": [
        {
            "name": "Ravi Kumar",
            "email": "patient@mysore.org",
            "password": "password123",
            "role": "patient",
        }
    ],
    "donors": DEFAULT_DONORS,
    "hospitals": DEFAULT_HOSPITALS,
}


def ensure_store():
    os.makedirs(DATA_DIR, exist_ok=True)
    if not os.path.exists(STORE_PATH):
        with open(STORE_PATH, "w", encoding="utf-8") as f:
            json.dump(DEFAULT_STORE, f, indent=2)


def load_store():
    ensure_store()
    try:
        with open(STORE_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
            if not isinstance(data, dict):
                return json.loads(json.dumps(DEFAULT_STORE))
            for key, val in DEFAULT_STORE.items():
                if key not in data:
                    data[key] = json.loads(json.dumps(val))
            return data
    except Exception:
        return json.loads(json.dumps(DEFAULT_STORE))


def save_store(data):
    ensure_store()
    with open(STORE_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/bootstrap", methods=["GET"])
def bootstrap():
    store = load_store()
    safe_donors = [
        {
            "name": d.get("name"),
            "locality": d.get("locality"),
            "bloodGroup": d.get("bloodGroup"),
            "lastDonated": d.get("lastDonated", ""),
            "phone": d.get("phone", ""),
        }
        for d in store.get("donors", [])
    ]
    return jsonify(
        {
            "hospitals": store.get("hospitals", []),
            "donors": safe_donors,
        }
    )


@app.route("/api/donor/register", methods=["POST"])
def donor_register():
    payload = request.get_json(silent=True) or {}
    name = (payload.get("name") or "").strip()
    password = payload.get("password") or ""
    email = (payload.get("email") or "").strip()
    phone = (payload.get("phone") or "").strip()
    locality = (payload.get("locality") or "Gokulam").strip()
    blood_group = (payload.get("bloodGroup") or "O+").strip()
    last_donated = (payload.get("lastDonated") or "").strip()

    if not name or not password:
        return jsonify({"ok": False, "message": "Name and Password are required."}), 400

    store = load_store()
    donors = store.get("donors", [])
    for idx, d in enumerate(donors):
        if d.get("name", "").strip().lower() == name.lower():
            donors[idx] = {
                "name": name,
                "email": email,
                "phone": phone,
                "locality": locality,
                "bloodGroup": blood_group,
                "lastDonated": last_donated,
                "password": password,
                "role": "donor",
            }
            break
    else:
        donors.append(
            {
                "name": name,
                "email": email,
                "phone": phone,
                "locality": locality,
                "bloodGroup": blood_group,
                "lastDonated": last_donated,
                "password": password,
                "role": "donor",
            }
        )

    store["donors"] = donors
    save_store(store)
    return jsonify(
        {
            "ok": True,
            "message": "Donor registered successfully! You can now sign in using your registered Name and Password.",
        }
    )


@app.route("/api/donor/login", methods=["POST"])
def donor_login():
    payload = request.get_json(silent=True) or {}
    name = (payload.get("name") or "").strip()
    password = payload.get("password") or ""

    store = load_store()
    for d in store.get("donors", []):
        if d.get("name", "").strip().lower() == name.lower() and d.get("password") == password:
            profile = {
                "name": d.get("name"),
                "email": d.get("email", ""),
                "phone": d.get("phone", ""),
                "locality": d.get("locality", "Gokulam"),
                "bloodGroup": d.get("bloodGroup", "O+"),
                "lastDonated": d.get("lastDonated", ""),
                "role": "donor",
            }
            return jsonify({"ok": True, "donor": profile})

    return jsonify({"ok": False, "message": "Invalid donor Name or Password."}), 401


if __name__ == "__main__":
    ensure_store()
    app.run(host="127.0.0.1", port=5000, debug=True)