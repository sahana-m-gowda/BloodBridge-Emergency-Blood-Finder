#include <algorithm>
#include <cctype>
#include <cmath>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>

struct Hospital {
    std::string id;
    std::string name;
    std::string locality;
    double lat;
    double lon;
    std::string phone;
    int oPlusUnits;
    int aPlusUnits;
};

struct Donor {
    std::string name;
    std::string email;
    std::string phone;
    std::string locality;
    std::string bloodGroup;
    std::string lastDonated;
    std::string password;
};

static std::string toLower(const std::string& s) {
    std::string out = s;
    for (char& ch : out) {
        ch = static_cast<char>(std::tolower(static_cast<unsigned char>(ch)));
    }
    return out;
}

static double deg2rad(double deg) {
    return deg * 3.14159265358979323846 / 180.0;
}

static double haversineKm(double lat1, double lon1, double lat2, double lon2) {
    const double R = 6371.0;
    double dLat = deg2rad(lat2 - lat1);
    double dLon = deg2rad(lon2 - lon1);
    double a = std::sin(dLat / 2.0) * std::sin(dLat / 2.0) +
               std::cos(deg2rad(lat1)) * std::cos(deg2rad(lat2)) *
               std::sin(dLon / 2.0) * std::sin(dLon / 2.0);
    double c = 2.0 * std::atan2(std::sqrt(a), std::sqrt(1.0 - a));
    return R * c;
}

static std::string sanitizeField(const std::string& s) {
    std::string out = s;
    for (char& ch : out) {
        if (ch == '|' || ch == '\n' || ch == '\r') ch = ' ';
    }
    return out;
}

static void saveDonorsToFile(const std::vector<Donor>& donors, const std::string& filePath) {
    std::ofstream out(filePath);
    if (!out) return;
    for (const auto& d : donors) {
        out << sanitizeField(d.name) << "|"
            << sanitizeField(d.email) << "|"
            << sanitizeField(d.phone) << "|"
            << sanitizeField(d.locality) << "|"
            << sanitizeField(d.bloodGroup) << "|"
            << sanitizeField(d.lastDonated) << "|"
            << sanitizeField(d.password) << "\n";
    }
}

static std::vector<Donor> loadDonorsFromFile(const std::string& filePath) {
    std::vector<Donor> donors;
    std::ifstream in(filePath);
    if (!in) return donors;
    std::string line;
    while (std::getline(in, line)) {
        if (line.empty()) continue;
        std::stringstream ss(line);
        Donor d;
        std::getline(ss, d.name, '|');
        std::getline(ss, d.email, '|');
        std::getline(ss, d.phone, '|');
        std::getline(ss, d.locality, '|');
        std::getline(ss, d.bloodGroup, '|');
        std::getline(ss, d.lastDonated, '|');
        std::getline(ss, d.password, '|');
        if (!d.name.empty() && !d.password.empty()) {
            donors.push_back(d);
        }
    }
    return donors;
}

static void runPatientDashboard(const std::vector<Hospital>& hospitals, double userLat, double userLon) {
    struct RankedHospital {
        Hospital h;
        double dist;
    };
    std::vector<RankedHospital> ranked;
    ranked.reserve(hospitals.size());
    for (const auto& h : hospitals) {
        ranked.push_back({h, haversineKm(userLat, userLon, h.lat, h.lon)});
    }
    std::sort(ranked.begin(), ranked.end(), [](const RankedHospital& a, const RankedHospital& b) {
        return a.dist < b.dist;
    });

    while (true) {
        std::cout << "\n=== BLOODBRIDGE PATIENT DASHBOARD (MYSORE) ===\n";
        std::cout << "1. View Nearest Hospitals & Blood Stock\n";
        std::cout << "2. Emergency Call Lookup by Hospital ID\n";
        std::cout << "3. Logout to Role Login Screen\n";
        std::cout << "Choose option: ";

        int choice = 0;
        if (!(std::cin >> choice)) {
            std::cin.clear();
            std::cin.ignore(10000, '\n');
            continue;
        }
        std::cin.ignore(10000, '\n');

        if (choice == 1) {
            std::cout << "\n--- Nearest Mysore Hospitals ---\n";
            for (const auto& item : ranked) {
                std::cout << "[" << item.h.id << "] " << item.h.name
                          << " (" << item.h.locality << ") - "
                          << std::fixed << std::setprecision(1) << item.dist << " km"
                          << " | O+: " << item.h.oPlusUnits
                          << " | A+: " << item.h.aPlusUnits << "\n";
            }
        } else if (choice == 2) {
            std::cout << "Enter Hospital ID (e.g. HOSP-01): ";
            std::string hid;
            std::getline(std::cin, hid);
            bool found = false;
            for (const auto& item : ranked) {
                if (toLower(item.h.id) == toLower(hid)) {
                    std::cout << "Hospital: " << item.h.name << " | Emergency Phone: " << item.h.phone << "\n";
                    found = true;
                    break;
                }
            }
            if (!found) std::cout << "Hospital ID not found.\n";
        } else if (choice == 3) {
            break;
        }
    }
}

static void runDonorPersonalDashboard(const Donor& donor) {
    while (true) {
        std::cout << "\n=== DONOR PERSONAL DASHBOARD (PRIVATE PROFILE) ===\n";
        std::cout << "Name         : " << donor.name << "\n";
        std::cout << "Blood Group  : " << donor.bloodGroup << "\n";
        std::cout << "Locality     : " << donor.locality << "\n";
        std::cout << "Phone        : " << donor.phone << "\n";
        std::cout << "Email        : " << donor.email << "\n";
        std::cout << "Last Donated : " << (donor.lastDonated.empty() ? "Not specified" : donor.lastDonated) << "\n";
        std::cout << "\n1. Refresh My Details\n";
        std::cout << "2. Logout to Role Login Screen\n";
        std::cout << "Choose option: ";

        int choice = 0;
        if (!(std::cin >> choice)) {
            std::cin.clear();
            std::cin.ignore(10000, '\n');
            continue;
        }
        std::cin.ignore(10000, '\n');

        if (choice == 2) {
            break;
        }
    }
}

int main() {
    const std::string donorsFile = "donors_db.txt";
    std::vector<Donor> donors = loadDonorsFromFile(donorsFile);

    std::vector<Hospital> hospitals = {
        {"HOSP-01", "K.R. Hospital Blood Bank", "Nazarbad", 12.3052, 76.6558, "+91 821 242 2085", 26, 18},
        {"HOSP-02", "JSS Hospital Blood Centre", "Bannimantap", 12.3264, 76.6489, "+91 821 233 5555", 30, 24},
        {"HOSP-03", "Apollo BGS Hospitals Blood Bank", "Kuvempunagar", 12.2886, 76.6317, "+91 821 256 8888", 21, 15},
        {"HOSP-04", "Manipal Hospital Mysore Blood Bank", "Hebbal", 12.3564, 76.6132, "+91 821 255 7777", 19, 14},
    };

    const double mysoreLat = 12.3051;
    const double mysoreLon = 76.6551;

    while (true) {
        std::cout << "\n========================================\n";
        std::cout << "         BLOODBRIDGE LOGIN SCREEN       \n";
        std::cout << "========================================\n";
        std::cout << "1. Patient Sign In\n";
        std::cout << "2. Donor Sign In (Registered Name & Password)\n";
        std::cout << "3. Donor Register\n";
        std::cout << "4. Exit\n";
        std::cout << "Select option: ";

        int opt = 0;
        if (!(std::cin >> opt)) {
            std::cin.clear();
            std::cin.ignore(10000, '\n');
            continue;
        }
        std::cin.ignore(10000, '\n');

        if (opt == 1) {
            std::string idOrEmail, password;
            std::cout << "Patient Email/Name: ";
            std::getline(std::cin, idOrEmail);
            std::cout << "Password: ";
            std::getline(std::cin, password);
            if (!idOrEmail.empty() && !password.empty()) {
                runPatientDashboard(hospitals, mysoreLat, mysoreLon);
            } else {
                std::cout << "Please enter both email/name and password.\n";
            }
        } else if (opt == 2) {
            std::string name, password;
            std::cout << "Registered Donor Name: ";
            std::getline(std::cin, name);
            std::cout << "Password: ";
            std::getline(std::cin, password);

            bool authenticated = false;
            for (const auto& d : donors) {
                if (toLower(d.name) == toLower(name) && d.password == password) {
                    authenticated = true;
                    runDonorPersonalDashboard(d);
                    break;
                }
            }
            if (!authenticated) {
                std::cout << "Invalid donor Name or Password.\n";
            }
        } else if (opt == 3) {
            Donor d;
            std::cout << "Donor Full Name: ";
            std::getline(std::cin, d.name);
            std::cout << "Email: ";
            std::getline(std::cin, d.email);
            std::cout << "Phone: ";
            std::getline(std::cin, d.phone);
            std::cout << "Mysore Locality: ";
            std::getline(std::cin, d.locality);
            std::cout << "Blood Group (e.g. O+, A+): ";
            std::getline(std::cin, d.bloodGroup);
            std::cout << "Last Donated (YYYY-MM-DD, optional): ";
            std::getline(std::cin, d.lastDonated);
            std::cout << "Set Password: ";
            std::getline(std::cin, d.password);

            if (d.name.empty() || d.password.empty()) {
                std::cout << "Name and Password are required.\n";
                continue;
            }

            bool replaced = false;
            for (auto& existing : donors) {
                if (toLower(existing.name) == toLower(d.name)) {
                    existing = d;
                    replaced = true;
                    break;
                }
            }
            if (!replaced) {
                donors.push_back(d);
            }
            saveDonorsToFile(donors, donorsFile);
            std::cout << "\n[SUCCESS] Donor registered! Sign in using your registered Name and Password to view your Donor Dashboard.\n";
        } else if (opt == 4) {
            break;
        }
    }

    return 0;
}