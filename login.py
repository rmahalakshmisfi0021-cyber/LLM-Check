import getpass
import hashlib
import hmac
import json
import os

USERS_FILE = "users.json"
ITERATIONS = 200_000


def hash_password(password, salt=None):
    salt = salt or os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, ITERATIONS)
    return salt.hex(), digest.hex()


def load_users():
    if not os.path.exists(USERS_FILE):
        return {}
    with open(USERS_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def save_users(users):
    with open(USERS_FILE, "w", encoding="utf-8") as f:
        json.dump(users, f, indent=2)


def register(username, password):
    users = load_users()
    if username in users:
        return False
    salt, digest = hash_password(password)
    users[username] = {"salt": salt, "hash": digest}
    save_users(users)
    return True


def authenticate(username, password):
    user = load_users().get(username)
    if user is None:
        # Hash anyway to keep timing similar for unknown users
        hash_password(password)
        return False
    _, digest = hash_password(password, bytes.fromhex(user["salt"]))
    return hmac.compare_digest(digest, user["hash"])


def main():
    print("=== Login ===")
    while True:
        choice = input("[1] Login  [2] Register  [3] Quit: ").strip()
        if choice == "3":
            print("Goodbye!")
            break
        if choice not in ("1", "2"):
            print("Invalid choice.\n")
            continue

        username = input("Username: ").strip()
        password = getpass.getpass("Password: ")
        if not username or not password:
            print("Username and password are required.\n")
            continue

        if choice == "2":
            if register(username, password):
                print("Registered successfully.\n")
            else:
                print("Username already exists.\n")
        elif authenticate(username, password):
            print(f"Welcome, {username}!\n")
        else:
            print("Invalid username or password.\n")


if __name__ == "__main__":
    main()
