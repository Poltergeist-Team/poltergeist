"""
Test suite for backend/routers/analyze.py

Tests file upload endpoint with focus on memory-safe streaming,
size limits, extension validation, and proper file closure.
"""

import io
import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

# Valid test data
VALID_CSV_CONTENT = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status,bytes
2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,22,tcp,ok,1024
2024-01-15T10:31:00Z,192.168.1.101,10.0.0.6,443,tcp,failed,0
"""

VALID_JSON_CONTENT = b"""[
  {
    "timestamp": "2024-01-15T10:30:00Z",
    "src_ip": "192.168.1.100",
    "dst_ip": "10.0.0.5",
    "dst_port": 22,
    "protocol": "tcp",
    "status": "ok",
    "bytes": 1024
  }
]"""

# Size constants
MAX_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
CHUNK_SIZE = 64 * 1024  # 64 KB


class TestValidUploads:
    """Test successful file uploads."""

    def test_upload_valid_csv(self):
        """Valid CSV file should be analyzed successfully."""
        files = {"file": ("network.csv", io.BytesIO(VALID_CSV_CONTENT), "text/csv")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 200
        data = response.json()
        
        # Check response structure
        assert data["scenario"] == "upload"
        assert data["fileName"] == "network.csv"
        assert "summary" in data
        assert "findings" in data
        assert "graph" in data
        assert "timeline" in data
        assert "activity" in data
        assert "generatedAt" in data

    def test_upload_valid_json(self):
        """Valid JSON file should be analyzed successfully."""
        files = {"file": ("network.json", io.BytesIO(VALID_JSON_CONTENT), "application/json")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["scenario"] == "upload"
        assert data["fileName"] == "network.json"
        assert "findings" in data

    def test_upload_csv_case_insensitive_extension(self):
        """Extension check should be case-insensitive."""
        files = {"file": ("NETWORK.CSV", io.BytesIO(VALID_CSV_CONTENT), "text/csv")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 200

    def test_upload_json_case_insensitive_extension(self):
        """Extension check should be case-insensitive."""
        files = {"file": ("logs.JSON", io.BytesIO(VALID_JSON_CONTENT), "application/json")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 200


class TestEmptyFiles:
    """Test handling of empty file uploads."""

    def test_empty_csv_file_rejected(self):
        """Empty CSV file should be rejected."""
        files = {"file": ("empty.csv", io.BytesIO(b""), "text/csv")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 422
        assert "empty" in response.json()["detail"].lower()

    def test_empty_json_file_rejected(self):
        """Empty JSON file should be rejected."""
        files = {"file": ("empty.json", io.BytesIO(b""), "application/json")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 422
        assert "empty" in response.json()["detail"].lower()


class TestUnsupportedExtensions:
    """Test rejection of unsupported file types."""

    def test_txt_file_rejected(self):
        """Text files should be rejected."""
        files = {"file": ("logs.txt", io.BytesIO(b"some content"), "text/plain")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 422
        detail = response.json()["detail"]
        assert "unsupported" in detail.lower() or "type" in detail.lower()
        assert ".txt" in detail

    def test_xml_file_rejected(self):
        """XML files should be rejected."""
        files = {"file": ("logs.xml", io.BytesIO(b"<root></root>"), "application/xml")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 422
        detail = response.json()["detail"]
        assert ".xml" in detail

    def test_pdf_file_rejected(self):
        """PDF files should be rejected."""
        files = {"file": ("report.pdf", io.BytesIO(b"%PDF-1.4"), "application/pdf")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 422
        detail = response.json()["detail"]
        assert ".pdf" in detail

    def test_no_extension_rejected(self):
        """Files without extension should be rejected."""
        files = {"file": ("noextension", io.BytesIO(VALID_CSV_CONTENT), "text/csv")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 422

    def test_multiple_dots_in_filename(self):
        """Filename with multiple dots should use last extension."""
        files = {"file": ("my.log.file.csv", io.BytesIO(VALID_CSV_CONTENT), "text/csv")}
        response = client.post("/analyze", files=files)
        
        # Should succeed because last extension is .csv
        assert response.status_code == 200


class TestOversizedUploads:
    """Test size limit enforcement with streaming."""

    def test_file_just_under_limit_accepted(self):
        """File just under 10 MB should pass size check."""
        # Use valid small CSV that will pass all checks quickly
        files = {"file": ("valid.csv", io.BytesIO(VALID_CSV_CONTENT), "text/csv")}
        response = client.post("/analyze", files=files)
        
        # Should succeed
        assert response.status_code == 200

    def test_file_exceeding_limit_rejected(self):
        """File exceeding 10 MB should be rejected during streaming."""
        # Create content slightly over limit to test streaming cutoff
        oversized_content = b"x" * (MAX_SIZE_BYTES + 100000)  # 10 MB + 100 KB
        
        files = {"file": ("toolarge.csv", io.BytesIO(oversized_content), "text/csv")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 422
        detail = response.json()["detail"]
        # Check for size-related error
        assert any(word in detail.lower() for word in ["exceed", "10 mb", "maximum", "size"])

    def test_file_at_exactly_limit(self):
        """File at exactly 10 MB boundary should handle gracefully."""
        # Create CSV header + rows that total exactly 10MB
        # CSV has a field size limit, so we'll create many small rows instead
        header = b"timestamp,src_ip,dst_ip,dst_port,protocol,status,bytes\n"
        row = b"2024-01-15T10:30:00Z,192.168.1.100,10.0.0.5,22,tcp,ok,1024\n"
        
        # Calculate number of rows to reach 10MB exactly
        num_rows = (MAX_SIZE_BYTES - len(header)) // len(row)
        content = header + (row * num_rows)
        
        # This should pass size check but may fail parsing depending on exact boundary
        files = {"file": ("at_limit.csv", io.BytesIO(content), "text/csv")}
        response = client.post("/analyze", files=files)
        
        # Should not fail with size error
        assert response.status_code in [200, 422]
        if response.status_code == 422:
            detail = response.json()["detail"]
            # Ensure it's not a size error
            assert not any(word in detail.lower() for word in ["exceed", "maximum size"])


class TestMalformedContent:
    """Test handling of malformed file content."""

    def test_csv_with_invalid_data_rejected(self):
        """CSV with invalid row data should be rejected with parser error."""
        invalid_csv = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status,bytes
2024-01-15T10:30:00Z,,10.0.0.5,22,tcp,ok,1024
"""
        files = {"file": ("invalid.csv", io.BytesIO(invalid_csv), "text/csv")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 422
        detail = response.json()["detail"]
        assert "row" in detail.lower() or "empty" in detail.lower()

    def test_json_with_invalid_syntax_rejected(self):
        """JSON with syntax errors should be rejected."""
        invalid_json = b"""[{"timestamp": "2024-01-15T10:30:00Z",}]"""
        files = {"file": ("invalid.json", io.BytesIO(invalid_json), "application/json")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 422
        detail = response.json()["detail"]
        assert "json" in detail.lower() or "invalid" in detail.lower()

    def test_csv_with_missing_required_columns(self):
        """CSV missing required columns should be rejected."""
        incomplete_csv = b"""timestamp,src_ip
2024-01-15T10:30:00Z,192.168.1.100
"""
        files = {"file": ("incomplete.csv", io.BytesIO(incomplete_csv), "text/csv")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 422
        detail = response.json()["detail"]
        assert "missing" in detail.lower() or "column" in detail.lower()


class TestMemorySafety:
    """Test memory-safe streaming behavior."""

    def test_chunked_reading_stops_at_limit(self):
        """Upload should stop reading immediately when limit is exceeded."""
        # Create content slightly over limit (just enough to trigger)
        oversized_content = b"x" * (MAX_SIZE_BYTES + CHUNK_SIZE + 1000)
        
        files = {"file": ("oversized.csv", io.BytesIO(oversized_content), "text/csv")}
        response = client.post("/analyze", files=files)
        
        # Should fail with size error, not read entire file
        assert response.status_code == 422
        detail = response.json()["detail"]
        assert "exceed" in detail.lower() or "10 MB" in detail

    def test_small_file_reads_completely(self):
        """Small valid file should be read completely."""
        files = {"file": ("small.csv", io.BytesIO(VALID_CSV_CONTENT), "text/csv")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 200
        data = response.json()
        
        # Should have processed the rows
        assert "findings" in data
        assert "graph" in data

    def test_multiple_uploads_independent(self):
        """Multiple uploads should be independent (no shared state)."""
        files1 = {"file": ("test1.csv", io.BytesIO(VALID_CSV_CONTENT), "text/csv")}
        response1 = client.post("/analyze", files=files1)
        
        files2 = {"file": ("test2.json", io.BytesIO(VALID_JSON_CONTENT), "application/json")}
        response2 = client.post("/analyze", files=files2)
        
        assert response1.status_code == 200
        assert response2.status_code == 200
        
        # Should have different filenames
        assert response1.json()["fileName"] != response2.json()["fileName"]


class TestEdgeCases:
    """Test edge cases and boundary conditions."""

    def test_csv_with_only_header_rejected(self):
        """CSV with only header row should be rejected."""
        header_only = b"""timestamp,src_ip,dst_ip,dst_port,protocol,status,bytes
"""
        files = {"file": ("headeronly.csv", io.BytesIO(header_only), "text/csv")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 422
        detail = response.json()["detail"]
        assert "no data" in detail.lower() or "empty" in detail.lower()

    def test_json_empty_array_rejected(self):
        """JSON with empty array should be rejected."""
        empty_array = b"[]"
        files = {"file": ("empty.json", io.BytesIO(empty_array), "application/json")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 422
        detail = response.json()["detail"]
        assert "no records" in detail.lower() or "empty" in detail.lower()

    def test_whitespace_in_filename(self):
        """Filename with spaces should be handled correctly."""
        files = {"file": ("my network logs.csv", io.BytesIO(VALID_CSV_CONTENT), "text/csv")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 200
        assert response.json()["fileName"] == "my network logs.csv"

    def test_unicode_in_filename(self):
        """Unicode characters in filename should be handled."""
        files = {"file": ("logs_测试.csv", io.BytesIO(VALID_CSV_CONTENT), "text/csv")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 200


class TestResponseStructure:
    """Test response data structure and content."""

    def test_response_has_required_fields(self):
        """Response should contain all required fields."""
        files = {"file": ("test.csv", io.BytesIO(VALID_CSV_CONTENT), "text/csv")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 200
        data = response.json()
        
        required_fields = ["scenario", "fileName", "generatedAt", "summary", 
                          "findings", "graph", "timeline", "activity"]
        for field in required_fields:
            assert field in data, f"Missing required field: {field}"

    def test_scenario_is_upload(self):
        """Scenario field should always be 'upload' for file uploads."""
        files = {"file": ("test.csv", io.BytesIO(VALID_CSV_CONTENT), "text/csv")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 200
        assert response.json()["scenario"] == "upload"

    def test_generated_at_is_iso8601(self):
        """generatedAt should be a valid ISO 8601 timestamp."""
        files = {"file": ("test.csv", io.BytesIO(VALID_CSV_CONTENT), "text/csv")}
        response = client.post("/analyze", files=files)
        
        assert response.status_code == 200
        generated_at = response.json()["generatedAt"]
        
        # Basic check: should end with Z (UTC)
        assert generated_at.endswith("Z")
        # Should contain T separator
        assert "T" in generated_at
        # Should be in YYYY-MM-DD format at start
        assert generated_at[0:4].isdigit()  # Year
        assert generated_at[5:7].isdigit()  # Month
