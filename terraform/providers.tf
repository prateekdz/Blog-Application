provider "aws" {
  region = var.aws_region
  default_tags {
    tags = {
      Project     = "Project-04"
      Application = "BlogReact"
      ManagedBy   = "Terraform"
    }
  }
}
