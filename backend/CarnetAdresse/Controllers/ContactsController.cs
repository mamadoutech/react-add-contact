using Application.DTOs;
using Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CarnetAdresse.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize] // toutes les actions exigent un jeton JWT valide (sinon 401)
    public class ContactsController : ControllerBase
    {
        private readonly IContactService _contactService;

        public ContactsController(IContactService contactService)
        {
            _contactService = contactService;
        }

        [HttpGet]
        public async Task<ActionResult<IReadOnlyList<ContactDTO>>> GetAll(CancellationToken cancellationToken)
            => Ok(await _contactService.GetAllAsync(cancellationToken));

        [HttpGet("{id:int}")]
        public async Task<ActionResult<ContactDTO>> GetById(int id, CancellationToken cancellationToken)
            => Ok(await _contactService.GetByIdAsync(id, cancellationToken));

        [HttpPost]
        public async Task<ActionResult<ContactDTO>> Create([FromBody] CreateContactDTO dto, CancellationToken cancellationToken)
        {
            var created = await _contactService.CreateAsync(dto, cancellationToken);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }

        [HttpPut("{id:int}")]
        public async Task<ActionResult<ContactDTO>> Update(int id, [FromBody] UpdateContactDTO dto, CancellationToken cancellationToken)
            => Ok(await _contactService.UpdateAsync(id, dto, cancellationToken));

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
        {
            await _contactService.DeleteAsync(id, cancellationToken);
            return NoContent();
        }
    }

}
