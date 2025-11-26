# Contributing to Astro Wizard Forms

Thank you for your interest in contributing! We welcome contributions from everyone.

## Getting Started

1. **Fork the repository** on GitHub
2. **Clone your fork**:
   ```bash
   git clone https://github.com/your-username/astro-wizard-forms.git
   cd astro-wizard-forms
   ```
3. **Install dependencies**:
   ```bash
   pnpm install
   ```

## Development Workflow

### Running Type Checks

```bash
pnpm check
```

### Testing Locally

Link the package locally to test in a project:

```bash
# In astro-wizard-forms directory
pnpm link --global

# In your test Astro project
pnpm link --global astro-wizard-forms
```

## Making Changes

1. **Create a branch** for your changes:
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes** following these guidelines:
   - Write clean, readable code
   - Follow existing code style and conventions
   - Add TypeScript types for all new code
   - Update documentation if needed

3. **Test your changes** thoroughly:
   - Test all field types
   - Test keyboard shortcuts
   - Test validation
   - Test on mobile and desktop

4. **Commit your changes**:
   ```bash
   git add .
   git commit -m "feat: add your feature description"
   ```

   Use conventional commit messages:
   - `feat:` for new features
   - `fix:` for bug fixes
   - `docs:` for documentation changes
   - `refactor:` for code refactoring
   - `test:` for test additions
   - `chore:` for maintenance tasks

5. **Push to your fork**:
   ```bash
   git push origin feature/your-feature-name
   ```

6. **Open a Pull Request** on GitHub

## Pull Request Guidelines

- **Describe your changes** clearly in the PR description
- **Reference any issues** the PR addresses
- **Keep PRs focused** - one feature/fix per PR
- **Update documentation** if you're adding/changing features
- **Be responsive** to feedback and questions

## Code Style

- Use **TypeScript** for all code
- Follow the existing code formatting
- Use **meaningful variable and function names**
- Add **comments** for complex logic
- Keep functions **small and focused**

## Adding New Field Types

If you're adding a new field type:

1. Add the type to `FieldType` in `form-types.ts`
2. Create a render function in `wizard-form-client.ts`
3. Add validation logic in `form-validation.ts`
4. Update the README with documentation
5. Add an example in the examples directory

## Documentation

- Update README.md for new features
- Add examples for new field types
- Include code samples in documentation
- Keep examples simple and clear

## Questions?

Feel free to open an issue for:
- Questions about contributing
- Feature discussions
- Bug reports
- Documentation improvements

## Code of Conduct

- Be respectful and inclusive
- Welcome newcomers
- Focus on constructive feedback
- Help others learn and grow

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

Thank you for contributing! 🎉
