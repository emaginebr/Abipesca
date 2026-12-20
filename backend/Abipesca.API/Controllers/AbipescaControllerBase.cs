using Abipesca.API.Extensions;
using Abipesca.Domain.Exceptions;
using Abipesca.DTO.Common;
using Microsoft.AspNetCore.Mvc;

namespace Abipesca.API.Controllers;

/// <summary>Maps business exceptions to HTTP responses with the { sucesso, mensagem, erros } body.</summary>
public abstract class AbipescaControllerBase : ControllerBase
{
    protected long CurrentUserId => User.GetUserId();

    protected async Task<IActionResult> Execute(Func<Task<IActionResult>> action)
    {
        try
        {
            return await action();
        }
        catch (FluentValidation.ValidationException ex)
        {
            var errors = ex.Errors.Select(e => e.ErrorMessage).Distinct().ToList();
            return BadRequest(ErrorResult.Of(errors.FirstOrDefault() ?? "Dados inválidos.", errors));
        }
        catch (Domain.Exceptions.ValidationException ex)
        {
            return BadRequest(ErrorResult.Of(ex.Message, ex.Errors));
        }
        catch (UnauthorizedException ex)
        {
            return Unauthorized(ErrorResult.Of(ex.Message));
        }
        catch (ForbiddenException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, ErrorResult.Of(ex.Message));
        }
        catch (NotFoundException ex)
        {
            return NotFound(ErrorResult.Of(ex.Message));
        }
        catch (ConflictException ex)
        {
            return Conflict(ErrorResult.Of(ex.Message));
        }
        catch (ServiceUnavailableException ex)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, ErrorResult.Of(ex.Message));
        }
        catch (TooManyRequestsException ex)
        {
            return StatusCode(StatusCodes.Status429TooManyRequests, ErrorResult.Of(ex.Message));
        }
        catch (ExternalServiceException ex)
        {
            return StatusCode(StatusCodes.Status502BadGateway, ErrorResult.Of(ex.Message));
        }
    }
}
