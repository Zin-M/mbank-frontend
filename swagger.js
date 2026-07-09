
window.onload = function() {
  // Build a system
  var url = window.location.search.match(/url=([^&]+)/);
  if (url && url.length > 1) {
    url = decodeURIComponent(url[1]);
  } else {
    url = window.location.origin;
  }
  var options = {
  "swaggerDoc": {
    "openapi": "3.0.0",
    "info": {
      "title": "MBank API",
      "version": "1.0.0",
      "description": "API documentation for the MBank backend"
    },
    "paths": {
      "/api/manager/login": {
        "post": {
          "tags": [
            "Manager Auth"
          ],
          "summary": "Manager Login",
          "description": "Authenticates an active manager and returns JWT tokens.",
          "requestBody": {
            "required": true,
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ManagerLoginInput"
                }
              }
            }
          },
          "responses": {
            "200": {
              "description": "Logged in successfully"
            },
            "400": {
              "description": "Invalid credentials"
            },
            "403": {
              "description": "Account deactivated"
            }
          }
        }
      },
      "/api/manager/refresh-token": {
        "post": {
          "tags": [
            "Manager Auth"
          ],
          "summary": "Refresh Manager JWT Token",
          "description": "Refreshes the manager access token using the refresh token.",
          "requestBody": {
            "required": true,
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ManagerRefreshTokenInput"
                }
              }
            }
          },
          "responses": {
            "200": {
              "description": "Token refreshed successfully"
            },
            "400": {
              "description": "Invalid or expired refresh token"
            }
          }
        }
      },
      "/api/manager/create": {
        "post": {
          "tags": [
            "Manager Auth"
          ],
          "summary": "Create a new manager (Admin only)",
          "description": "Only Admin-role managers can create new managers. Managers cannot self-register.",
          "security": [
            {
              "bearerAuth": []
            }
          ],
          "requestBody": {
            "required": true,
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/CreateManagerInput"
                }
              }
            }
          },
          "responses": {
            "201": {
              "description": "Manager created successfully"
            },
            "400": {
              "description": "Validation failed or email already registered"
            },
            "401": {
              "description": "Unauthorized"
            },
            "403": {
              "description": "Forbidden – Admin role required"
            }
          }
        }
      },
      "/api/manager/managers/{managerId}": {
        "patch": {
          "tags": [
            "Manager Auth"
          ],
          "summary": "Update a manager account (Admin only)",
          "description": "Allows Admin-role managers to update branch, role, name, email, password, or active status for a manager account.",
          "security": [
            {
              "bearerAuth": []
            }
          ],
          "parameters": [
            {
              "in": "path",
              "name": "managerId",
              "required": true,
              "schema": {
                "type": "string",
                "format": "uuid"
              }
            }
          ],
          "requestBody": {
            "required": true,
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/UpdateManagerInput"
                }
              }
            }
          },
          "responses": {
            "200": {
              "description": "Manager updated successfully"
            },
            "400": {
              "description": "Validation failed or email already registered"
            },
            "401": {
              "description": "Unauthorized"
            },
            "403": {
              "description": "Forbidden – Admin role required"
            },
            "404": {
              "description": "Manager or branch not found"
            }
          }
        },
        "delete": {
          "tags": [
            "Manager Auth"
          ],
          "summary": "Delete a manager account (Admin only)",
          "description": "Allows Admin-role managers to delete another manager account.",
          "security": [
            {
              "bearerAuth": []
            }
          ],
          "parameters": [
            {
              "in": "path",
              "name": "managerId",
              "required": true,
              "schema": {
                "type": "string",
                "format": "uuid"
              }
            }
          ],
          "responses": {
            "200": {
              "description": "Manager deleted successfully"
            },
            "400": {
              "description": "Admin cannot delete their own account"
            },
            "401": {
              "description": "Unauthorized"
            },
            "403": {
              "description": "Forbidden – Admin role required"
            },
            "404": {
              "description": "Manager not found"
            }
          }
        }
      },
      "/api/manager/profile": {
        "get": {
          "tags": [
            "Manager Auth"
          ],
          "summary": "Get manager profile",
          "description": "Returns the authenticated manager's profile information.",
          "security": [
            {
              "bearerAuth": []
            }
          ],
          "responses": {
            "200": {
              "description": "Manager profile"
            },
            "401": {
              "description": "Unauthorized"
            }
          }
        },
        "patch": {
          "tags": [
            "Manager Auth"
          ],
          "summary": "Update manager profile",
          "description": "Allows manager to update their full name and/or password. Email cannot be changed.",
          "security": [
            {
              "bearerAuth": []
            }
          ],
          "requestBody": {
            "required": true,
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/UpdateManagerProfileInput"
                }
              }
            }
          },
          "responses": {
            "200": {
              "description": "Profile updated successfully"
            },
            "400": {
              "description": "Validation failed or current password is incorrect"
            },
            "401": {
              "description": "Unauthorized"
            }
          }
        }
      },
      "/api/auth/register": {
        "post": {
          "tags": [
            "Auth"
          ],
          "summary": "Register a new customer",
          "description": "Creates a new customer account and sends an OTP for verification.",
          "requestBody": {
            "required": true,
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/RegisterInput"
                }
              }
            }
          },
          "responses": {
            "201": {
              "description": "OTP sent to your email"
            },
            "400": {
              "description": "Validation failed or email already registered"
            }
          }
        }
      },
      "/api/auth/verify-otp": {
        "post": {
          "tags": [
            "Auth"
          ],
          "summary": "Verify customer email with OTP",
          "description": "Verifies the customer's email address using the OTP sent during registration. Status becomes Pending_Approval.",
          "requestBody": {
            "required": true,
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/VerifyOtpInput"
                }
              }
            }
          },
          "responses": {
            "200": {
              "description": "Email verified successfully. Your account is pending approval."
            },
            "400": {
              "description": "Invalid OTP or expired"
            }
          }
        }
      },
      "/api/auth/resend-otp": {
        "post": {
          "tags": [
            "Auth"
          ],
          "summary": "Resend verification OTP",
          "description": "Invalidates old OTPs and sends a new one.",
          "requestBody": {
            "required": true,
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ResendOtpInput"
                }
              }
            }
          },
          "responses": {
            "200": {
              "description": "OTP resent to your email"
            },
            "400": {
              "description": "Customer not found or already verified"
            }
          }
        }
      },
      "/api/auth/login": {
        "post": {
          "tags": [
            "Auth"
          ],
          "summary": "Customer Login",
          "description": "Authenticates an active customer and returns JWT tokens.",
          "requestBody": {
            "required": true,
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/LoginInput"
                }
              }
            }
          },
          "responses": {
            "200": {
              "description": "Logged in successfully"
            },
            "400": {
              "description": "Invalid credentials or account not active"
            }
          }
        }
      },
      "/api/auth/refresh-token": {
        "post": {
          "tags": [
            "Auth"
          ],
          "summary": "Refresh JWT Token",
          "description": "Refreshes the access token using the refresh token.",
          "requestBody": {
            "required": true,
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/RefreshTokenInput"
                }
              }
            }
          },
          "responses": {
            "200": {
              "description": "Token refreshed successfully"
            },
            "400": {
              "description": "Invalid or expired refresh token"
            }
          }
        }
      }
    },
    "components": {
      "schemas": {
        "ManagerLoginInput": {
          "type": "object",
          "required": [
            "email",
            "password"
          ],
          "properties": {
            "email": {
              "type": "string",
              "format": "email"
            },
            "password": {
              "type": "string"
            }
          }
        },
        "CreateManagerInput": {
          "type": "object",
          "required": [
            "branchId",
            "role",
            "fullName",
            "email",
            "password"
          ],
          "properties": {
            "branchId": {
              "type": "string",
              "format": "uuid"
            },
            "role": {
              "type": "string",
              "enum": [
                "Admin",
                "Branch_Manager"
              ]
            },
            "fullName": {
              "type": "string",
              "minLength": 2
            },
            "email": {
              "type": "string",
              "format": "email"
            },
            "password": {
              "type": "string",
              "minLength": 8
            }
          }
        },
        "UpdateManagerProfileInput": {
          "type": "object",
          "required": [
            "currentPassword"
          ],
          "properties": {
            "fullName": {
              "type": "string",
              "minLength": 2
            },
            "currentPassword": {
              "type": "string"
            },
            "newPassword": {
              "type": "string",
              "minLength": 8
            }
          }
        },
        "UpdateManagerInput": {
          "type": "object",
          "properties": {
            "branchId": {
              "type": "string",
              "format": "uuid"
            },
            "role": {
              "type": "string",
              "enum": [
                "Admin",
                "Branch_Manager"
              ]
            },
            "fullName": {
              "type": "string",
              "minLength": 2
            },
            "email": {
              "type": "string",
              "format": "email"
            },
            "password": {
              "type": "string",
              "minLength": 8
            },
            "isActive": {
              "type": "boolean"
            }
          }
        },
        "ManagerRefreshTokenInput": {
          "type": "object",
          "required": [
            "refreshToken"
          ],
          "properties": {
            "refreshToken": {
              "type": "string"
            }
          }
        },
        "RegisterInput": {
          "type": "object",
          "required": [
            "fullName",
            "email",
            "password"
          ],
          "properties": {
            "fullName": {
              "type": "string",
              "minLength": 2
            },
            "email": {
              "type": "string",
              "format": "email"
            },
            "password": {
              "type": "string",
              "minLength": 8
            }
          }
        },
        "LoginInput": {
          "type": "object",
          "required": [
            "email",
            "password"
          ],
          "properties": {
            "email": {
              "type": "string",
              "format": "email"
            },
            "password": {
              "type": "string"
            }
          }
        },
        "VerifyOtpInput": {
          "type": "object",
          "required": [
            "email",
            "otp"
          ],
          "properties": {
            "email": {
              "type": "string",
              "format": "email"
            },
            "otp": {
              "type": "string",
              "minLength": 6,
              "maxLength": 6
            }
          }
        },
        "ResendOtpInput": {
          "type": "object",
          "required": [
            "email"
          ],
          "properties": {
            "email": {
              "type": "string",
              "format": "email"
            }
          }
        },
        "RefreshTokenInput": {
          "type": "object",
          "required": [
            "refreshToken"
          ],
          "properties": {
            "refreshToken": {
              "type": "string"
            }
          }
        }
      }
    },
    "tags": []
  },
  "customOptions": {}
};
  url = options.swaggerUrl || url
  var urls = options.swaggerUrls
  var customOptions = options.customOptions
  var spec1 = options.swaggerDoc
  var swaggerOptions = {
    spec: spec1,
    url: url,
    urls: urls,
    dom_id: '#swagger-ui',
    deepLinking: true,
    presets: [
      SwaggerUIBundle.presets.apis,
      SwaggerUIStandalonePreset
    ],
    plugins: [
      SwaggerUIBundle.plugins.DownloadUrl
    ],
    layout: "StandaloneLayout"
  }
  for (var attrname in customOptions) {
    swaggerOptions[attrname] = customOptions[attrname];
  }
  var ui = SwaggerUIBundle(swaggerOptions)

  if (customOptions.oauth) {
    ui.initOAuth(customOptions.oauth)
  }

  if (customOptions.preauthorizeApiKey) {
    const key = customOptions.preauthorizeApiKey.authDefinitionKey;
    const value = customOptions.preauthorizeApiKey.apiKeyValue;
    if (!!key && !!value) {
      const pid = setInterval(() => {
        const authorized = ui.preauthorizeApiKey(key, value);
        if(!!authorized) clearInterval(pid);
      }, 500)

    }
  }

  if (customOptions.authAction) {
    ui.authActions.authorize(customOptions.authAction)
  }

  window.ui = ui
}
