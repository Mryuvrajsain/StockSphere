from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status

def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)

    if response is not None:
        detail = "An error occurred."
        code = getattr(exc, 'default_code', 'error')
        field_errors = {}

        if isinstance(response.data, dict):
            if 'detail' in response.data:
                detail = str(response.data['detail'])
            else:
                detail = "Validation error"
                field_errors = response.data
        elif isinstance(response.data, list):
            detail = response.data[0] if response.data else "Error"

        formatted_data = {
            "detail": detail,
            "code": code,
            "field_errors": field_errors
        }
        response.data = formatted_data

    return response
