"""
watsonx.ai Granite generator (IBM-only).
This file calls the IBM watsonx.ai Generation API (Granite)
to write the final, cited answer.
"""
from typing import Optional
import os, requests
from dotenv import load_dotenv
from pathlib import Path

# --- 1. Load Credentials ---
# Load .env variables from 'backend/server/.env'
env_path = Path(__file__).parent.parent / '.env'
load_dotenv(dotenv_path=env_path) 

# --- Correctly load variables from .env ---
API_KEY    = os.getenv("WX_API_KEY")
PROJECT_ID = os.getenv("WX_PROJECT_ID")
MODEL_ID   = os.getenv("WX_MODEL_ID", "granite-3-8b-instruct-v2") # Using a common Granite model
REGION_URL = os.getenv("WX_REGION_URL") or f"https://{os.getenv('WX_REGION','us-south')}.ml.cloud.ibm.com"

_token = None # Shared, cached token

def _get_iam_token() -> Optional[str]:
    """
    Gets a new IAM token from IBM Cloud using the API key.
    """
    global _token
    if not API_KEY:
        print("Error: WX_API_KEY environment variable not set.")
        return None
    try:
        r = requests.post(
            "https://iam.cloud.ibm.com/identity/token",
            data={
                "grant_type": "urn:ibm:params:oauth:grant-type:apikey",
                "apikey": API_KEY,
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"},
            timeout=30,
        )
        print("IAM token status:", r.status_code, flush=True)
        if r.status_code != 200:
            print(f"Error getting token (Status {r.status_code}): {r.text}")
            return None
        
        _token = r.json().get("access_token")
        return _token
    
    except Exception as e:
        print(f"Exception getting token: {e}")
        return None

def _get_valid_token() -> Optional[str]:
    """
    Returns the cached token, or gets a new one if it's missing/expired.
    """
    global _token
    if not _token:
        print("No token, getting a new one...")
        _get_iam_token()
    return _token

def call_granite(prompt_str: str) -> str | None:
    """
    HTTP call to watsonx.ai granite.
    Accepts a single 'prompt_str' (which matches what orchestrator.py sends).
    """
    token = _get_valid_token()
    if not token or not PROJECT_ID or not MODEL_ID:
        print("Error: Missing token, Project ID, or Model ID for Granite.")
        return None
    
    try:
        url = f"{REGION_URL}/ml/v1/text/generation"
        params = {"version": "2024-05-17"} # Use a recent, valid version
        payload = {
            "model_id": MODEL_ID,
            "project_id": PROJECT_ID,
            "input": prompt_str,
            # tell watsonx which project to bill/use
            "project_id": PROJECT_ID,
            # "projectId": PROJECT_ID,
            "parameters": {
                "decoding_method": "greedy",
                "max_new_tokens": 512,
                "repetition_penalty": 1.05,
                "stop_sequences": ["\n\n"] # Stop generation on double newline
            }
        }
        headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
        
        res = requests.post(url, params=params, json=payload, headers=headers, timeout=60)
        
        # This handles an expired token
        if res.status_code == 401:
            print("Token expired, refreshing and retrying...")
            token = _get_iam_token() # Force a refresh
            headers["Authorization"] = f"Bearer {token}"
            res = requests.post(url, params=params, json=payload, headers=headers, timeout=60)

        if res.status_code != 200:
            print(f"Granite API Error (Status {res.status_code}): {res.text}")
            return None
        
        # --- This fixes the typo ---
        data = res.json() 
        generated_text = (data.get("results") or [{}])[0].get("generated_text")
        
        return generated_text.strip() if generated_text else None

    except Exception as e:
        print(f"Exception during Granite call: {e}")
        return None