
import os
import tempfile

from PIL import Image, UnidentifiedImageError


MAX_IMAGE_SIZE = 10 * 1024 * 1024  # 10 MB

ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}


def validate_and_save_image(uploaded_file):

    temp_path = None
    total_size = 0
    validated = False

    try:
        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=".tmp"
        ) as temp_file:

            temp_path = temp_file.name

            while True:
                chunk = uploaded_file.file.read(1024 * 1024)

                if not chunk:
                    break

                total_size += len(chunk)

                if total_size > MAX_IMAGE_SIZE:
                    raise ValueError("Image size must not exceed 10 MB")

                temp_file.write(chunk)

        with Image.open(temp_path) as image:

            if image.format not in ALLOWED_FORMATS:
                raise ValueError(
                    "Only JPEG, PNG and WEBP images are allowed"
                )

            image.verify()

        validated = True
        return temp_path

    except (UnidentifiedImageError, OSError):
        raise ValueError("Uploaded file is not a valid image")

    finally:
        if not validated and temp_path and os.path.exists(temp_path):
            os.remove(temp_path)