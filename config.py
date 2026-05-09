import os

BASE_DIR = os.path.abspath(os.path.dirname(__file__))

class Config:
    SECRET_KEY = 'superstore-dashboard-2024'
    CSV_PATH = os.path.join(BASE_DIR, 'superstore_data.csv')
