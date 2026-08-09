import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from "http-status-codes";
import { categoryService } from '../services/category.service';
import { sendSuccess } from '../utils/http-response';
import { parseId } from '../utils/parse-id';

export class CategoryController {
    listar = async (request: Request, response: Response, next: NextFunction) => {
        const resultado = await categoryService.listar();
        return response.status(StatusCodes.OK).json({
            success: true,
            data: resultado,
        });

    };
    listarActivos = async (request: Request, response: Response, next: NextFunction) => {
        const resultado = await categoryService.listarActivos();
        return response.status(StatusCodes.OK).json({
            success: true,
            data: resultado,
        });

    };
    obtenerPorId = async (request: Request, response: Response, next: NextFunction) => {
        const id = parseId(request.params.id);

        if (isNaN(id)) {
            return response.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "Invalid ID" });
        }

        const category = await categoryService.obtenerPorId(id);
        if (!category) {
            return response.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Category not found" });
        }

        return response.status(StatusCodes.OK).json({ success: true, data: category });
    };

    crear = async (request: Request, response: Response, next: NextFunction) => {
        const category = await categoryService.crear(request.body);
        return sendSuccess(
            response,
            category,
            "Category created successfully",
            StatusCodes.CREATED
        );
    }

    actualizar = async (request: Request, response: Response, next: NextFunction) => {
        const id = parseId(request.params.id);
        const category = await categoryService.actualizar(id, request.body);
        return sendSuccess(
            response,
            category,
            "Category updated successfully"
        );
    }

    changeState = async (request: Request, response: Response, next: NextFunction) => {
        const id = parseId(request.params.id);
        const category = await categoryService.changeState(id);
        if (!category) {
            return response.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Category not found" });
        }
        return sendSuccess(
            response,
            category,
            "Category state changed successfully"
        );
    }
}

