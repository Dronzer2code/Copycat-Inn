"""Publish validated character bytes with the model directory's inherited ACL."""
import os
from pathlib import Path
from uuid import uuid4


def publish_glb(destination: Path, data: bytes) -> None:
    # On Windows a rename preserves the staging file's permissions. Create
    # a fresh file next to the destination so it inherits the public ACL.
    staging = destination.with_name(f".{destination.name}.{uuid4().hex}.tmp")
    stream = staging.open("xb")
    try:
        with stream:
            stream.write(data)
        os.replace(staging, destination)
    except BaseException:
        staging.unlink(missing_ok=True)
        raise
