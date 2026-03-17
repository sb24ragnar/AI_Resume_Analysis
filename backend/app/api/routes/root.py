from fastapi import APIRouter

router = APIRouter()


@router.get("/")
def root():
    return {
        "message": "Graduate Job Match AI backend is running",
        "project": "Graduate Job Match AI",
    }