# Security Policy

## Supported Versions

We release patches for security vulnerabilities. Which versions are eligible for receiving such patches depends on the CVSS v3.0 Rating:

| Version | Supported          |
| ------- | ------------------ |
| Latest  | :white_check_mark: |
| < Latest| :x:                |

## Reporting a Vulnerability

If you discover a security vulnerability, please do **not** create a public GitHub issue. Instead, please email the maintainers directly or create a private security advisory.

When reporting a vulnerability, please include:
- A description of the vulnerability
- Steps to reproduce the issue
- Potential impact
- Suggested fix (if any)

We will respond to security reports within 48 hours and work with you to address the issue.

## Security Best Practices

When deploying this application:

1. **Never commit `.env` files** - Always use `.env.example` as a template
2. **Use strong Supabase RLS policies** - Review and test all Row Level Security policies
3. **Rotate API keys regularly** - Update your Supabase keys periodically
4. **Keep dependencies updated** - Run `npm audit` regularly and update packages
5. **Review invite codes** - Ensure invite codes are properly secured and expired when no longer needed
6. **Monitor audit logs** - Regularly review the audit log for suspicious activity

