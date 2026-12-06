package problem

// Details implements RFC 9457 (Problem Details for HTTP APIs)
type Details struct {
	Type          string           `json:"type" validate:"required" example:"https://kingmobilindo.com/problems/invalid-credentials"`
	Title         string           `json:"title" validate:"required" example:"Invalid Credentials"`
	Status        int              `json:"status" validate:"required" example:"401"`
	Detail        string           `json:"detail" validate:"required" example:"Username/email or password is incorrect."`
	Instance      string           `json:"instance" validate:"required" example:"/api/token/"`
	Code          string           `json:"code" validate:"required" example:"auth.invalid_credentials"`
	TraceID       string           `json:"trace_id,omitempty" example:"req_9f8a7b6c5d4e3f2a"`
	InvalidParams []FieldViolation `json:"invalid_params,omitempty"`
}

type FieldViolation struct {
	Field   string `json:"field" validate:"required" example:"email"`
	Pointer string `json:"pointer" validate:"required" example:"#/email"`
	Detail  string `json:"detail" validate:"required" example:"must be a valid email address"`
	Code    string `json:"code,omitempty" example:"email"`
}

type Spec struct {
	Type   string
	Title  string
	Status int
}
