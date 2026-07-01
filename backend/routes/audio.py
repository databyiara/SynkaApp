from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel
import edge_tts

router = APIRouter(prefix="/audio", tags=["audio"])

class AudioRequest(BaseModel):
    text: str
    voice: str
    rate: str = "+0%"
    pitch: str = "+0Hz"

@router.post("/generate")
async def generate_audio(request: AudioRequest):
    try:
        communicate = edge_tts.Communicate(
            request.text, 
            request.voice,
            rate=request.rate,
            pitch=request.pitch
        )
        audio_data = b""
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                audio_data += chunk["data"]
        
        if not audio_data:
            raise HTTPException(status_code=500, detail="Failed to generate audio")
            
        return Response(content=audio_data, media_type="audio/mpeg")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
