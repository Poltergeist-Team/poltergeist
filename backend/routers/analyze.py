"""
routers/analyze.py

POST /analyze
  - Accepts a multipart file upload (field name: "file")
  - Validates extension (.csv or .json) and size (max 10 MB)
  - Parses the log rows
  - Runs all detection rules
  - Builds graph, timeline, activity, summary
  - Returns a full AnalysisResult JSON object

Error responses follow FastAPI's default 422 shape so the frontend
ApiError handling works without changes.
"""

from datetime import datetime, timezone

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import JSONResponse

from pipeline.parser import FileSizeError, parse_logs
from pipeline.rules import run_all_rules
from pipeline.builder import build_graph, build_timeline, build_activity, build_summary

router = APIRouter(tags=["analyze"])

ALLOWED_EXTENSIONS = {".csv", ".json"}
MAX_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB


async def _read_file_with_limit(file: UploadFile, max_size: int, chunk_size: int = 65536) -> bytes:
    """
    Read an uploaded file in chunks, stopping immediately if size limit is exceeded.
    
    Args:
        file: The uploaded file
        max_size: Maximum allowed size in bytes
        chunk_size: Size of each read chunk (default 64KB)
    
    Returns:
        The complete file content as bytes
    
    Raises:
        HTTPException: If file exceeds size limit or is empty
    """
    chunks = []
    total_size = 0
    
    try:
        while True:
            chunk = await file.read(chunk_size)
            if not chunk:
                break
            
            total_size += len(chunk)
            
            # Stop immediately if limit exceeded
            if total_size > max_size:
                raise HTTPException(
                    status_code=422,
                    detail=f"File exceeds maximum size of {max_size // (1024 * 1024)} MB. Upload aborted at {total_size // 1024} KB.",
                )
            
            chunks.append(chunk)
        
        content = b"".join(chunks)
        
        if len(content) == 0:
            raise HTTPException(status_code=422, detail="Uploaded file is empty.")
        
        return content
    
    finally:
        # Ensure file is closed even if an error occurs
        await file.close()


@router.post("/analyze")
async def analyze(file: UploadFile = File(...)):
    """
    Upload a network log file (.csv or .json) and receive a full
    AnalysisResult with findings, graph, timeline and activity data.
    """
    # ---- 1. Extension check ------------------------------------------------
    filename = file.filename or ""
    ext = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Unsupported file type '{ext or '(none)'}'. "
                f"Upload a .csv or .json file."
            ),
        )

    # ---- 2. Stream file with size limit ------------------------------------
    content = await _read_file_with_limit(file, MAX_SIZE_BYTES)

    # ---- 3. Parse rows ------------------------------------------------------
    try:
        rows = parse_logs(filename, content)
    except FileSizeError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    # ---- 4. Run detection rules --------------------------------------------
    findings = run_all_rules(rows)

    # ---- 5. Build result components ----------------------------------------
    graph    = build_graph(rows, findings)
    timeline = build_timeline(findings)
    activity = build_activity(rows, findings)
    summary  = build_summary(rows, findings)

    # ---- 6. Assemble AnalysisResult ----------------------------------------
    result = {
        "scenario":    "upload",
        "fileName":    filename,
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "summary":     summary,
        "findings":    findings,
        "graph":       graph,
        "timeline":    timeline,
        "activity":    activity,
    }

    return JSONResponse(content=result)
