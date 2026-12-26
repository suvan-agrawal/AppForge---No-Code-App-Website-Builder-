package com.appforge.backend.project;

import org.springframework.http.HttpStatus;

import com.appforge.backend.common.ApiException;

import tools.jackson.databind.JsonNode;

/**
 * Checks that page content is a well-formed component tree:
 * {"type": "button", "props": {...}, "children": [ ...same shape... ]}
 * The limits protect the server from huge or deeply nested payloads.
 */
final class PageContentValidator {

    static final int MAX_DEPTH = 20;
    static final int MAX_NODES = 2000;
    static final int MAX_CHARS = 1_000_000;

    private PageContentValidator() {
    }

    static void validate(JsonNode root) {
        if (root == null || !root.isObject()) {
            throw bad("content must be a JSON object");
        }
        if (root.toString().length() > MAX_CHARS) {
            throw bad("content is too large");
        }
        int[] count = { 0 };
        check(root, 1, count);
    }

    private static void check(JsonNode node, int depth, int[] count) {
        if (depth > MAX_DEPTH) {
            throw bad("components are nested too deeply (max " + MAX_DEPTH + ")");
        }
        if (++count[0] > MAX_NODES) {
            throw bad("too many components (max " + MAX_NODES + ")");
        }
        if (!node.isObject()) {
            throw bad("every component must be a JSON object");
        }
        JsonNode type = node.get("type");
        if (type == null || !type.isString() || type.asString().isBlank() || type.asString().length() > 50) {
            throw bad("every component needs a 'type' text of 1-50 characters");
        }
        JsonNode props = node.get("props");
        if (props != null && !props.isObject()) {
            throw bad("'props' must be an object");
        }
        JsonNode children = node.get("children");
        if (children != null) {
            if (!children.isArray()) {
                throw bad("'children' must be an array");
            }
            for (JsonNode child : children) {
                check(child, depth + 1, count);
            }
        }
    }

    private static ApiException bad(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, "Invalid page content: " + message);
    }
}
