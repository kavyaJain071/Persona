from flask import Blueprint, jsonify, request

from ..applications import FIELDS, validate_application
from ..database import applications, insert_document
from .common import json_body, require_user

blueprint = Blueprint("applications", __name__)


def _response(document: dict) -> dict:
    return {"id": document["_id"], **{field: document.get(field, "") for field in FIELDS}}


@blueprint.route("/applications", methods=["GET", "POST"])
def list_or_create():
    user_id = require_user()
    if request.method == "GET":
        saved = applications.find({"user_id": user_id}).sort("_id", -1)
        return jsonify({"applications": [_response(item) for item in saved]})

    values, error = validate_application(json_body())
    if error:
        return jsonify({"success": False, "message": error}), 400
    document = insert_document("applications", {"user_id": user_id, **values})
    return jsonify({"success": True, "application": _response(document)}), 201


@blueprint.route("/applications/<int:application_id>", methods=["PUT", "DELETE"])
def update_or_delete(application_id: int):
    query = {"_id": application_id, "user_id": require_user()}
    if applications.find_one(query) is None:
        return jsonify({"success": False, "message": "Application not found"}), 404

    if request.method == "DELETE":
        applications.delete_one(query)
        return jsonify({"success": True})

    values, error = validate_application(json_body())
    if error:
        return jsonify({"success": False, "message": error}), 400
    applications.update_one(query, {"$set": values})
    return jsonify({"success": True, "application": _response({"_id": application_id, **values})})
