from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_root_route():
    response = client.get("/api/v1/")
    assert response.status_code == 200
    data = response.json()
    assert "message" in data
    assert data["project"] == "Graduate Job Match AI"