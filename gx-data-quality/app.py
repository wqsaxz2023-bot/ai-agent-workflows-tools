"""Read-only GX validation endpoint. Never repairs or writes business data."""
import os
import secrets
import uuid
import hashlib
import great_expectations as gx
import pandas as pd
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="Business Data Quality", docs_url=None, redoc_url=None, openapi_url=None)

class Payload(BaseModel):
    profile: str
    rows: list[dict] = Field(max_length=5000)

PROFILES = {
    "ecommerce": {"required": ["id", "store_id", "metric_date", "product_id"], "optional": []},
    "product_costs": {"required": ["id", "store_id", "sku"], "optional": ["bare_product_cost", "normal_outbound_shipping"]},
    "buyers": {"required": ["id", "company"], "optional": ["website"]},
}

def validate(profile, rows):
    if profile not in PROFILES:
        raise ValueError("Unknown profile")
    if not rows:
        return {"status": "no_data", "row_count": 0, "checks": [], "engine": gx.__version__}
    frame = pd.DataFrame(rows)
    context = gx.get_context(mode="ephemeral")
    source = context.data_sources.add_pandas(name="input_" + uuid.uuid4().hex)
    asset = source.add_dataframe_asset(name="input")
    batch = asset.add_batch_definition_whole_dataframe("all").get_batch(batch_parameters={"dataframe": frame})
    checks = []
    for column in PROFILES[profile]["required"] + PROFILES[profile]["optional"]:
        required = column in PROFILES[profile]["required"]
        if column not in frame:
            checks.append({"column": column, "rule": "present", "success": False, "severity": "error" if required else "warning"})
            continue
        expectation = gx.expectations.ExpectColumnValuesToNotBeNull(column=column)
        result = batch.validate(expectation)
        checks.append({"column": column, "rule": "not_null", "success": bool(result.success), "unexpected_count": result.result.get("unexpected_count", 0), "severity": "error" if required else "warning"})
        blanks = int(frame[column].map(lambda v: isinstance(v, str) and not v.strip()).sum())
        if blanks:
            checks.append({"column": column, "rule": "not_blank", "success": False, "unexpected_count": blanks, "severity": "error" if required else "warning"})
    if "id" in frame:
        result = batch.validate(gx.expectations.ExpectColumnValuesToBeUnique(column="id"))
        checks.append({"column": "id", "rule": "unique", "success": bool(result.success), "unexpected_count": result.result.get("unexpected_count", 0), "severity": "error"})
    return {"status": "failed" if any(not c["success"] and c["severity"] == "error" for c in checks) else "warning" if any(not c["success"] for c in checks) else "passed", "row_count": len(rows), "checks": checks, "engine": gx.__version__, "mode": "report_only"}

@app.get("/health")
def health():
    return {"ok": True, "engine": gx.__version__, "profiles": list(PROFILES)}

@app.post("/validate")
def run(payload: Payload, authorization: str = Header(default="")):
    expected = os.environ.get("GX_SERVICE_TOKEN_SHA256", "")
    supplied = authorization[7:] if authorization.startswith("Bearer ") else ""
    if not expected or not supplied or not secrets.compare_digest(hashlib.sha256(supplied.encode()).hexdigest(), expected):
        raise HTTPException(401, "Unauthorized")
    try:
        return validate(payload.profile, payload.rows)
    except ValueError as exc:
        raise HTTPException(400, str(exc))

if __name__ == "__main__":
    good = validate("ecommerce", [{"id":"row", "store_id":"s", "metric_date":"2026-11-03", "product_id":"p"}])
    bad = validate("buyers", [{"id":"b", "company":None, "organization_id":"o", "website":None}])
    assert good["status"] == "passed", good
    assert bad["status"] == "failed", bad
    assert validate("buyers", [])["status"] == "no_data"
    print("GX", gx.__version__, "both profiles: valid/invalid/empty checks passed")
