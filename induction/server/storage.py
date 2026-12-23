"""Supabase Data API adapter. Only the server holds the secret key.

Stored per participant: email, username and a list of results. A result is the submission's
SHA-256, its time and its public and private [accuracy, macro F1]. Neither ZIPs nor reports
are stored."""
import os

import httpx


class UsernameTaken(Exception):
    pass


class ConcurrentUpdate(Exception):
    pass


class Storage:
    def __init__(self, url):
        key = os.environ["SUPABASE_SECRET_KEY"]
        self.client = httpx.Client(base_url=url.rstrip("/") + "/rest/v1/", headers={"apikey": key}, timeout=8)

    def request(self, method, path, *, params=None, body=None, prefer=None):
        headers = {"Prefer": prefer} if prefer else None
        response = self.client.request(method, path, params=params, json=body, headers=headers)
        if response.status_code == 409 and response.json().get("code") == "23505":
            raise UsernameTaken
        response.raise_for_status()
        return response.json() if response.content else None

    def user(self, email, columns="username,state,revision"):
        rows = self.request("GET", "induction_users", params={"email": "eq." + email, "select": columns})
        return rows[0] if rows else None

    def create_user(self, email, username):
        self.request("POST", "induction_users", params={"on_conflict": "email"},
                     body={"email": email, "username": username, "state": {"results": []}},
                     prefer="resolution=ignore-duplicates,return=minimal")

    def update_user(self, email, change):
        """Apply change(state) with an optimistic revision check, retrying on conflicts."""
        for _ in range(12):
            user = self.user(email)
            if user is None:
                return None
            state = user["state"]
            result = change(state)
            if result is None:
                return None
            revision = user["revision"]
            rows = self.request("PATCH", "induction_users",
                                params={"email": "eq." + email, "revision": "eq." + str(revision), "select": "revision"},
                                body={"state": state, "revision": revision + 1}, prefer="return=representation")
            if rows:
                return result
        raise ConcurrentUpdate

    def controls(self):
        return self.request("GET", "induction_controls", params={"id": "eq.true"})[0]

    def update_controls(self, values):
        self.request("PATCH", "induction_controls", params={"id": "eq.true"}, body=values)

    def leaderboard(self, private):
        return self.request("POST", "rpc/induction_leaderboard", body={"use_private": private})

    def counts(self):
        return self.request("POST", "rpc/induction_counts", body={})
